/**
 * PDF generation with pdf-lib:
 *   - class set worksheets (one page per student, QR code on each page)
 *   - next-morning plan
 *   - one-page board of education progress report
 */
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { qrPng, routingLine, type PagePayload } from "./qr";
import type { PlanContent } from "./plan";

const GREEN = rgb(0x24 / 255, 0x63 / 255, 0x2c / 255);
const INK = rgb(0.18, 0.23, 0.18);
const SUB = rgb(0.4, 0.45, 0.4);
const RULE = rgb(0.79, 0.84, 0.79);

/** Standard PDF fonts only cover WinAnsi; swap characters they can't draw. */
const clean = (s: string) => s.replace(/[≥]/g, ">=").replace(/[≤]/g, "<=").replace(/[✓]/g, "v").replace(/[✕]/g, "x").replace(/[÷]/g, "/").replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[^\x00-\xFF–—•…€™]/g, "");

function wrap(text: string, font: PDFFont, size: number, width: number) {
  const lines: string[] = [];
  for (const para of clean(text).split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      const t = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(t, size) > width && line) { lines.push(line); line = word; } else line = t;
    }
    lines.push(line);
  }
  return lines;
}

/** A tiny layout helper that flows text down the page and adds pages as needed. */
class Writer {
  page!: PDFPage; y = 0;
  constructor(public doc: PDFDocument, public font: PDFFont, public bold: PDFFont, public margin = 54) { this.newPage(); }
  newPage() { this.page = this.doc.addPage([612, 792]); this.y = 792 - this.margin; }
  get width() { return 612 - this.margin * 2; }
  text(t: string, o: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; indent?: number; gap?: number } = {}) {
    const size = o.size ?? 10.5, f = o.bold ? this.bold : this.font, x = this.margin + (o.indent ?? 0);
    for (const line of wrap(t, f, size, this.width - (o.indent ?? 0))) {
      if (this.y < this.margin + size) this.newPage();
      this.page.drawText(line, { x, y: this.y - size, size, font: f, color: o.color ?? INK });
      this.y -= size * 1.35;
    }
    this.y -= o.gap ?? 4;
  }
  rule() { this.page.drawLine({ start: { x: this.margin, y: this.y }, end: { x: 612 - this.margin, y: this.y }, thickness: 0.7, color: RULE }); this.y -= 10; }
}

async function base() {
  const doc = await PDFDocument.create();
  return { doc, font: await doc.embedFont(StandardFonts.Helvetica), bold: await doc.embedFont(StandardFonts.HelveticaBold) };
}

// ---------------------------------------------------------------------------
export type SheetStudent = { id: string; name: string; period: number };
export type SheetAssignment = { id: string; title: string; teacher: string; teacherId: string; school: string; items: { number: number; prompt: string; standardId: string }[] };

export async function classSetPdf(a: SheetAssignment, roster: SheetStudent[]) {
  const { doc, font, bold } = await base();
  const stds = [...new Set(a.items.map((i) => i.standardId))].join(", ");
  for (const s of roster) {
    const page = doc.addPage([612, 792]);
    const payload: PagePayload = { d: "LCSD", s: "LMS", t: a.teacherId, p: s.period, sid: s.id, a: a.id, pg: 1 };
    const qr = await doc.embedPng(await qrPng(payload, 300));
    page.drawImage(qr, { x: 470, y: 650, width: 96, height: 96 });
    page.drawText(clean(routingLine(payload)), { x: 340, y: 640, size: 6.5, font, color: SUB });
    page.drawText(clean(a.title), { x: 54, y: 726, size: 16, font: bold, color: INK });
    page.drawText(clean(`Standards: ${stds}`), { x: 54, y: 708, size: 9, font, color: SUB });
    page.drawText(clean(`${a.school} · ${a.teacher} · Period ${s.period}`), { x: 54, y: 694, size: 9, font, color: SUB });
    page.drawText(clean(`Name: ${s.name}`), { x: 54, y: 664, size: 12, font: bold, color: INK });
    let y = 610;
    const slot = Math.min(120, 540 / Math.max(a.items.length, 1));
    for (const it of a.items) {
      wrap(`${it.number}. ${it.prompt}`, font, 11, 330).forEach((l, i) => page.drawText(l, { x: 54, y: y - i * 14, size: 11, font, color: INK }));
      page.drawRectangle({ x: 400, y: y - 46, width: 158, height: 52, borderColor: RULE, borderWidth: 1 });
      page.drawText("Answer", { x: 404, y: y - 2, size: 7, font, color: SUB });
      y -= slot;
    }
    page.drawText("Adaptis · Write your final answer in the box. Scan face up.", { x: 54, y: 36, size: 8, font, color: SUB });
  }
  return doc.save();
}

// ---------------------------------------------------------------------------
export async function planPdf(meta: { period: number; teacher: string; status: string }, c: PlanContent) {
  const { doc, font, bold } = await base();
  const w = new Writer(doc, font, bold);
  w.text(`TOMORROW · ${new Date(c.lesson.date + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }).toUpperCase()}`, { size: 9, color: GREEN, bold: true });
  w.text("Next-morning plan", { size: 20, bold: true, gap: 2 });
  w.text(`Unit 1 · ${c.lesson.title} · ${meta.teacher} · Period ${meta.period} · ${meta.status}`, { size: 9.5, color: SUB, gap: 10 });
  w.text(`Why this plan: ${c.why.headline}. ${c.why.detail}`, { bold: true, color: GREEN, gap: 8 });
  w.rule();
  w.text("10-minute whole-class reteach", { size: 13, bold: true, gap: 1 });
  w.text(`Focus standard ${c.reteach.standardId} · ${c.reteach.standardDescription}`, { size: 9, color: SUB, gap: 6 });
  w.text(c.summary, { gap: 6 });
  w.text(c.reteach.text, { gap: 10 });
  w.rule();
  w.text("Open gaps (students below 50%)", { size: 13, bold: true });
  w.text(c.openGaps.map((g) => `${g.standardId} ${g.name}: ${g.students}`).join("   ·   ") || "None", { gap: 10 });
  w.rule();
  w.text("Small groups by gap", { size: 13, bold: true });
  for (const g of c.groups) {
    w.text(`${g.label} · ${g.name} · ${g.focus}`, { bold: true, gap: 1 });
    w.text(g.students.map((s) => s.name).join(", "), { size: 9.5, color: SUB, indent: 12, gap: 8 });
  }
  w.rule();
  w.text("Practice sets", { size: 13, bold: true });
  for (const ps of c.practiceSets) {
    w.text(`${ps.title} (${ps.standardId})`, { bold: true, gap: 1 });
    ps.problems.forEach((p, i) => w.text(`${i + 1}. ${p.q}   (key: ${p.a})`, { size: 9.5, indent: 12, gap: 0 }));
    w.y -= 8;
  }
  return doc.save();
}

// ---------------------------------------------------------------------------
export type BoardData = {
  district: string; date: string; schools: { name: string; teachers: number; students: number; items: number; hours: number; gapsClosed: number; agreement: number }[];
  gapsClosed: number; timeCut: number; agreement: number; hours: number; items: number; teachers: number;
};
export async function boardReportPdf(d: BoardData) {
  const { doc, font, bold } = await base();
  const w = new Writer(doc, font, bold, 60);
  const pc = (x: number) => `${Math.round(x * 100)}%`;
  w.text("Adaptis pilot progress report", { size: 20, bold: true, color: GREEN, gap: 2 });
  w.text(`${d.district} · Grade 6 Mathematics · Report date ${d.date}`, { size: 10, color: SUB, gap: 14 });
  w.text("Pilot targets", { size: 13, bold: true });
  const targets: [string, number, number][] = [["Identified learning gaps closed", d.gapsClosed, 0.5], ["Reduction in grading time", d.timeCut, 0.25], ["Grading agreement with teachers", d.agreement, 0.95]];
  for (const [label, v, t] of targets) {
    w.text(`${label}: ${pc(v)}   (target >= ${pc(t)}, ${v >= t ? "met" : "in progress"})`, { gap: 2 });
    const y = w.y;
    w.page.drawRectangle({ x: 60, y: y - 8, width: 300, height: 7, color: rgb(0.89, 0.93, 0.88) });
    w.page.drawRectangle({ x: 60, y: y - 8, width: 300 * Math.min(v, 1), height: 7, color: GREEN });
    w.page.drawLine({ start: { x: 60 + 300 * t, y: y - 11 }, end: { x: 60 + 300 * t, y: y + 2 }, thickness: 1.2, color: INK });
    w.y -= 20;
  }
  w.y -= 6;
  w.text("Time given back to teachers", { size: 13, bold: true });
  w.text(`${d.items.toLocaleString()} student answers graded overnight, giving back ${d.hours.toFixed(1)} hours to ${d.teachers} teachers since September (1.5 minutes per answer).`, { gap: 12 });
  w.text("By school", { size: 13, bold: true });
  const cols = [60, 230, 290, 350, 420, 480];
  const head = ["School", "Teachers", "Students", "Hours", "Gaps closed", "Agreement"];
  head.forEach((h, i) => w.page.drawText(h, { x: cols[i], y: w.y - 10, size: 9, font: bold, color: SUB }));
  w.y -= 18;
  for (const s of d.schools) {
    [s.name, String(s.teachers), String(s.students), s.hours.toFixed(1), pc(s.gapsClosed), pc(s.agreement)].forEach((v, i) => w.page.drawText(clean(v), { x: cols[i], y: w.y - 10, size: 10, font, color: INK }));
    w.y -= 18;
  }
  w.y -= 10;
  w.text("How it works", { size: 13, bold: true });
  w.text("Teachers print assignments with a QR code on each page, scan the class set on the school copier, and review every AI grade and lesson plan before anything reaches students. Grades under 95% confidence are flagged for a teacher check.", { gap: 8 });
  w.text("Privacy: student data is never sold or used to train outside AI models, is stored in the U.S., is deleted at contract end, and complies with FERPA, COPPA and NY Education Law §2-d.", { gap: 16 });
  w.text("Adaptis, Inc. · Sample data only · all names are fictional", { size: 8.5, color: SUB });
  return doc.save();
}
