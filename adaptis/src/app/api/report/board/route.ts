/** GET: one-page board of education progress report (PDF). */
import { districtRollup } from "@/lib/admin";
import { boardReportPdf } from "@/lib/pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET() {
  const d = districtRollup();
  const bytes = await boardReportPdf({
    district: d.district.name, date: new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
    schools: d.schools.map((s) => ({ name: s.school.name, teachers: s.teachers.length, students: s.students, items: s.items, hours: s.hours, gapsClosed: s.gaps.closed / (s.gaps.found || 1), agreement: s.agreement })),
    gapsClosed: d.gaps.rate, timeCut: d.timeCut, agreement: d.agreement, hours: d.hours, items: d.items, teachers: d.teachers,
  });
  return new Response(Buffer.from(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="adaptis-board-report.pdf"' } });
}
