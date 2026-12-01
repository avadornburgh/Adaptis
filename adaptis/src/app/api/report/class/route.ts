/** GET ?period=: a short class progress report (PDF). */
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { classStats, getTeacherBundle } from "@/lib/queries";

export const runtime = "nodejs";
export async function GET(req: Request) {
  const period = Number(new URL(req.url).searchParams.get("period"));
  const b = getTeacherBundle();
  const st = classStats(b, period);
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 792]);
  const f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.18, 0.23, 0.18);
  let y = 730;
  const line = (t: string, size = 11, bold = false) => { page.drawText(t, { x: 54, y, size, font: bold ? fb : f, color: ink }); y -= size * 1.6; };
  line(`Period ${period} progress report`, 18, true);
  line(`Lakeview Middle School · Ms. Rivera · Unit 1: Ratios & Rates`, 10);
  y -= 8;
  line(`Class average: ${Math.round(st.avg * 100)}%   On pace: ${st.onPace} of ${st.studs.length} students`);
  line(`Students with 2+ standards at Not yet: ${st.flaggedStudents}   Items waiting for teacher check: ${st.pending}`);
  y -= 8;
  line("By standard", 13, true);
  st.byStd.forEach((s) => line(`${s.std.id} ${s.std.name}: ${Math.round(s.avg * 100)}% correct · ${s.M} mastered, ${s.E} emerging, ${s.N} not yet`, 10));
  y -= 8;
  line("Sample data only · all names are fictional", 8);
  return new Response(Buffer.from(await doc.save()), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="period-${period}-report.pdf"` } });
}
