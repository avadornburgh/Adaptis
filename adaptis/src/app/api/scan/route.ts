/** POST multipart "files": start grading uploaded page images / PDFs. Returns { jobId }. */
import { NextResponse } from "next/server";
import { startJob } from "@/lib/grading";

export const runtime = "nodejs";
const MAX_BYTES = 40 * 1024 * 1024;

export async function POST(req: Request) {
  const form = await req.formData();
  const files = form.getAll("files").filter((f): f is File => f instanceof File);
  if (!files.length) return NextResponse.json({ error: "No files uploaded" }, { status: 400 });
  if (files.reduce((a, f) => a + f.size, 0) > MAX_BYTES) return NextResponse.json({ error: "Upload is larger than 40 MB" }, { status: 413 });
  const ok = files.filter((f) => /^(image\/(png|jpeg|webp|gif)|application\/pdf)$/.test(f.type) || /\.(png|jpe?g|webp|pdf)$/i.test(f.name));
  if (!ok.length) return NextResponse.json({ error: "Upload PNG, JPG, WEBP or PDF files" }, { status: 400 });
  const job = await startJob(await Promise.all(ok.map(async (f) => ({ name: f.name, type: f.type, data: Buffer.from(await f.arrayBuffer()) }))));
  return NextResponse.json({ jobId: job.id });
}
