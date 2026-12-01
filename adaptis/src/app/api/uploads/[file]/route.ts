/** GET: serve an uploaded scan image from data/uploads (kept out of /public so it works after `next build`). */
import fs from "node:fs";
import path from "node:path";
import { UPLOAD_DIR } from "@/lib/grading";

export const runtime = "nodejs";
const TYPES: Record<string, string> = { png: "image/png", jpeg: "image/jpeg", jpg: "image/jpeg", webp: "image/webp", gif: "image/gif" };

export function GET(_: Request, { params }: { params: { file: string } }) {
  const name = path.basename(params.file); // no path traversal
  const full = path.join(UPLOAD_DIR, name);
  if (!fs.existsSync(full)) return new Response("Not found", { status: 404 });
  return new Response(fs.readFileSync(full), { headers: { "Content-Type": TYPES[name.split(".").pop()!] ?? "application/octet-stream", "Cache-Control": "private, max-age=3600" } });
}
