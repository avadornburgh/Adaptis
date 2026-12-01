/**
 * Scan → route → grade pipeline.
 *
 * 1. Each uploaded page is routed to a student + assignment by its QR code
 *    (or, if the QR can't be read, by the printed routing line that Claude reads).
 * 2. The page is graded:
 *      - with Claude (vision) when ANTHROPIC_API_KEY is set, or
 *      - with stored sample results when it isn't, so the demo never breaks.
 * 3. Every item gets: answer as read, correct/incorrect, partial credit, confidence, reason.
 *    Items under 95% confidence are flagged and wait in the teacher's review queue.
 *
 * Jobs run in the background inside the Next.js server; the browser polls
 * /api/scan/[jobId] for progress.
 */
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { PDFDocument } from "pdf-lib";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { decodeQr, parseRoutingLine, type PagePayload } from "./qr";
import { gradePageWithClaude, hasClaude, type ItemGrade, type KeyItem } from "./claude";
import { CONFIDENCE_THRESHOLD } from "./mastery";
import { SAMPLE_SCANS, DEMO_TEACHER } from "./sample-data";

export type PageResult = {
  pageId: string; fileName: string; studentId: string | null; studentName: string | null; assignmentTitle: string | null;
  status: "graded" | "unreadable" | "error"; source: "claude" | "sample"; imagePath: string | null;
  items: (ItemGrade & { flagged: boolean })[]; message?: string;
};
export type Job = {
  id: string; total: number; done: number; status: "running" | "done"; mode: "claude" | "sample";
  results: PageResult[]; startedAt: string;
};

const g = globalThis as unknown as { __adaptisJobs?: Map<string, Job> };
export const jobs = (g.__adaptisJobs ??= new Map());

type InPage = { name: string; data: Buffer | null; mediaType: string; simulatedFor?: string };

export const UPLOAD_DIR = path.join(process.cwd(), "data", "uploads");

/**
 * Phone photos are often 12MP+, rotated via EXIF, or HEIC. Copier scans pass through untouched;
 * anything large or unusual is auto-rotated, capped at 2400px and re-encoded as JPEG
 * (Claude's image limit is 5MB, and the QR reader works best on upright pages).
 */
async function normalizeImage(data: Buffer, type: string): Promise<{ data: Buffer; mediaType: string }> {
  const plain = ["image/png", "image/jpeg", "image/webp"].includes(type);
  try {
    const meta = await sharp(data).metadata();
    const big = Math.max(meta.width ?? 0, meta.height ?? 0) > 2400 || data.length > 4_000_000;
    const rotated = (meta.orientation ?? 1) !== 1;
    if (plain && !big && !rotated) return { data, mediaType: type };
    const out = await sharp(data).rotate().resize({ width: 2400, height: 2400, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
    return { data: out, mediaType: "image/jpeg" };
  } catch {
    return { data, mediaType: type }; // unreadable by sharp: let the pipeline handle/flag it as before
  }
}

/** Split PDFs into single pages; normalize images. */
async function explodeFiles(files: { name: string; data: Buffer; type: string }[]): Promise<InPage[]> {
  const out: InPage[] = [];
  for (const f of files) {
    if (f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")) {
      const src = await PDFDocument.load(f.data);
      for (let i = 0; i < src.getPageCount(); i++) {
        const one = await PDFDocument.create();
        const [pg] = await one.copyPages(src, [i]);
        one.addPage(pg);
        out.push({ name: `${f.name} (page ${i + 1})`, data: Buffer.from(await one.save()), mediaType: "application/pdf" });
      }
    } else {
      out.push({ name: f.name, ...(await normalizeImage(f.data, f.type || "image/png")) });
    }
  }
  return out;
}

export async function startJob(files: { name: string; data: Buffer; type: string }[]): Promise<Job> {
  return launch(await explodeFiles(files));
}

/**
 * "Use sample scans": the three real sample images in /public/samples, plus
 * simulated pages for the rest of Period 3 so the class set is complete (28 pages).
 */
export function startSampleJob(): Job {
  const dir = path.join(process.cwd(), "public", "samples");
  const pages: InPage[] = SAMPLE_SCANS.map((s) => ({ name: s.file, data: fs.readFileSync(path.join(dir, s.file)), mediaType: "image/png" }));
  const sampleIds = new Set<string>(SAMPLE_SCANS.map((s) => s.studentId));
  const rest = db.select().from(schema.students).where(eq(schema.students.classId, `${DEMO_TEACHER}-3`)).all().filter((s) => !sampleIds.has(s.id));
  rest.forEach((s) => pages.push({ name: `copier-scan-${s.id}.png (simulated)`, data: null, mediaType: "image/png", simulatedFor: s.id }));
  return launch(pages);
}

function launch(pages: InPage[]): Job {
  const job: Job = { id: randomUUID(), total: pages.length, done: 0, status: "running", mode: hasClaude() ? "claude" : "sample", results: [], startedAt: new Date().toISOString() };
  jobs.set(job.id, job);
  // Run in the background; process a few pages at a time.
  (async () => {
    const queue = [...pages];
    const worker = async () => {
      for (let p = queue.shift(); p; p = queue.shift()) {
        try { job.results.push(await processPage(job, p)); }
        catch (e) { job.results.push({ pageId: randomUUID(), fileName: p.name, studentId: null, studentName: null, assignmentTitle: null, status: "error", source: job.mode, imagePath: null, items: [], message: (e as Error).message }); }
        job.done++;
        if (job.mode === "sample") await new Promise((r) => setTimeout(r, 90)); // pace the demo so the progress bar is visible
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    job.status = "done";
  })();
  return job;
}

function answerKey(assignmentId: string): KeyItem[] {
  return db.select().from(schema.assignmentItems).where(eq(schema.assignmentItems.assignmentId, assignmentId)).all()
    .sort((a, b) => a.number - b.number)
    .map((i) => ({ number: i.number, prompt: i.prompt, answerKey: i.answerKey, standardId: i.standardId }));
}

async function processPage(job: Job, p: InPage): Promise<PageResult> {
  const pageId = randomUUID();
  // ---- 1. Route the page ----
  let payload: PagePayload | null = null;
  if (p.simulatedFor) {
    payload = { d: "LCSD", s: "LMS", t: DEMO_TEACHER, p: 3, sid: p.simulatedFor, a: `${DEMO_TEACHER}-A7`, pg: 1 };
  } else if (p.data && p.mediaType.startsWith("image/")) {
    payload = await decodeQr(p.data);
  }

  // Save the image so the review queue can show it
  let imagePath: string | null = null;
  if (p.data && p.mediaType.startsWith("image/")) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const ext = p.mediaType.split("/")[1] || "png";
    fs.writeFileSync(path.join(UPLOAD_DIR, `${pageId}.${ext}`), p.data);
    imagePath = `/api/uploads/${pageId}.${ext}`; // served by app/api/uploads/[file]
  }

  // ---- 2. Grade it ----
  let grades: ItemGrade[] | null = null;
  let source: "claude" | "sample" = "sample";
  if (job.mode === "claude" && p.data) {
    const key = payload ? answerKey(payload.a) : null;
    const res = await gradePageWithClaude({ data: p.data, mediaType: p.mediaType }, key);
    source = "claude";
    if (!payload && res.routingLine) {
      // QR unreadable (or PDF page): route by the printed line, then grade again with the right key
      payload = parseRoutingLine(res.routingLine);
      if (payload) grades = (await gradePageWithClaude({ data: p.data, mediaType: p.mediaType }, answerKey(payload.a))).items;
    } else grades = res.items;
  }
  if (!payload) {
    return { pageId, fileName: p.name, studentId: null, studentName: null, assignmentTitle: null, status: "unreadable", source, imagePath, items: [],
      message: job.mode === "claude" ? "Couldn't find the QR code or routing line on this page." : "Couldn't read the QR code. PDF pages and damaged codes need an API key so Claude can read the printed routing line." };
  }
  const student = db.select().from(schema.students).where(eq(schema.students.id, payload.sid)).get();
  const assignment = db.select().from(schema.assignments).where(eq(schema.assignments.id, payload.a)).get();
  if (!student || !assignment) {
    return { pageId, fileName: p.name, studentId: payload.sid, studentName: null, assignmentTitle: null, status: "unreadable", source, imagePath, items: [], message: "QR code refers to a student or assignment that isn't in this school." };
  }
  if (!grades) grades = sampleGrades(payload.sid, payload.a, p.name);

  // ---- 3. Save grades (replace any earlier grading of this student's page) ----
  const items = db.select().from(schema.assignmentItems).where(eq(schema.assignmentItems.assignmentId, assignment.id)).all();
  const now = new Date().toISOString();
  db.transaction((tx) => {
    tx.delete(schema.gradedItems).where(and(eq(schema.gradedItems.studentId, student.id), eq(schema.gradedItems.assignmentId, assignment.id))).run();
    tx.insert(schema.scanPages).values({ id: pageId, jobId: job.id, assignmentId: assignment.id, studentId: student.id, page: payload!.pg, imagePath, status: "graded", source, createdAt: now }).run();
    for (const gi of grades!) {
      const item = items.find((i) => i.number === gi.number);
      if (!item) continue;
      const flagged = gi.confidence < CONFIDENCE_THRESHOLD;
      tx.insert(schema.gradedItems).values({
        id: randomUUID(), studentId: student.id, assignmentId: assignment.id, itemId: item.id, standardId: item.standardId, scanPageId: pageId,
        answerRead: gi.answerRead, aiCorrect: gi.correct, correct: gi.correct, partialCredit: gi.partialCredit, confidence: gi.confidence, reason: gi.reason,
        flagged, confirmed: !flagged, changed: false, gradedAt: now,
      }).run();
    }
    tx.update(schema.assignments).set({ status: "graded" }).where(eq(schema.assignments.id, assignment.id)).run();
  });

  return { pageId, fileName: p.name, studentId: student.id, studentName: `${student.firstName} ${student.lastName}`, assignmentTitle: assignment.title,
    status: "graded", source, imagePath, items: grades.map((x) => ({ ...x, flagged: x.confidence < CONFIDENCE_THRESHOLD })) };
}

// ---------------------------------------------------------------------------
// Sample grader (no API key): stored results for the sample scans, and a
// deterministic simulation based on the student's past work for other pages.
// ---------------------------------------------------------------------------
function hash(s: string) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; }
const num = (s: string) => s.replace(/[^0-9.]/g, "");

function sampleGrades(studentId: string, assignmentId: string, fileName: string): ItemGrade[] {
  const key = db.select().from(schema.assignmentItems).where(eq(schema.assignmentItems.assignmentId, assignmentId)).all().sort((a, b) => a.number - b.number);
  const sample = SAMPLE_SCANS.find((s) => s.studentId === studentId && fileName.includes(s.file.replace(".png", "")));
  if (sample) {
    return key.map((k, i) => {
      if (sample.messyItem === k.number) return { number: k.number, answerRead: "46", correct: false, partialCredit: null, confidence: 0.62, reason: "Handwriting unclear: second digit could be 0 or 6" };
      const ans = sample.answers[i];
      const ok = num(ans) === num(k.answerKey);
      const known = (JSON.parse(k.commonErrors) as [string, string][]).find(([w]) => num(w) === num(ans));
      return { number: k.number, answerRead: ans, correct: ok, partialCredit: null, confidence: 0.975, reason: ok ? "Matches the answer key" : known?.[1] ?? "Does not match the answer key" };
    });
  }
  // Simulated: probability of a correct answer = student's past accuracy on that standard
  const past = db.select().from(schema.gradedItems).where(eq(schema.gradedItems.studentId, studentId)).all().filter((x) => x.assignmentId !== assignmentId);
  return key.map((k) => {
    const onStd = past.filter((x) => x.standardId === k.standardId);
    const p = onStd.length ? onStd.filter((x) => x.correct).length / onStd.length : 0.75;
    const r = hash(studentId + k.id);
    const ok = r < Math.min(0.97, p + 0.05);
    const errs = JSON.parse(k.commonErrors) as [string, string][];
    const w = errs[Math.floor(hash(k.id + studentId) * errs.length)] ?? ["?", "Does not match the answer key"];
    const conf = hash("c" + studentId + k.id) < 0.04 ? 0.8 + hash("d" + k.id + studentId) * 0.12 : 0.955 + hash("e" + studentId + k.id) * 0.044;
    return { number: k.number, answerRead: ok ? k.answerKey : w[0], correct: ok, partialCredit: null, confidence: conf, reason: conf < CONFIDENCE_THRESHOLD ? "Handwriting partly unclear" : ok ? "Matches the answer key" : w[1] };
  });
}

/** Called by the review queue: approve the AI's grade or change it. */
export function reviewItem(id: string, action: "approve" | "change") {
  const gi = db.select().from(schema.gradedItems).where(eq(schema.gradedItems.id, id)).get();
  if (!gi) throw new Error("Item not found");
  const correct = action === "change" ? !gi.aiCorrect : gi.aiCorrect;
  db.update(schema.gradedItems).set({ correct, changed: action === "change", confirmed: true, reviewedAt: new Date().toISOString() }).where(eq(schema.gradedItems.id, id)).run();
  return { ...gi, correct, changed: action === "change", confirmed: true };
}

export function pendingItems(studentIds: string[]) {
  return db.select().from(schema.gradedItems).where(and(inArray(schema.gradedItems.studentId, studentIds), eq(schema.gradedItems.confirmed, false))).all();
}
