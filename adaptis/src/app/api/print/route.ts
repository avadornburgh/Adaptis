/** GET ?assignment=&period=: class set PDF, one page per student with a QR code. */
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { classSetPdf } from "@/lib/pdf";

export const runtime = "nodejs";
export async function GET(req: Request) {
  const u = new URL(req.url);
  const aid = u.searchParams.get("assignment")!, period = Number(u.searchParams.get("period"));
  const a = db.select().from(schema.assignments).where(eq(schema.assignments.id, aid)).get();
  if (!a) return new Response("Assignment not found", { status: 404 });
  const teacher = db.select().from(schema.teachers).where(eq(schema.teachers.id, a.teacherId)).get()!;
  const school = db.select().from(schema.schools).where(eq(schema.schools.id, teacher.schoolId)).get()!;
  const items = db.select().from(schema.assignmentItems).where(eq(schema.assignmentItems.assignmentId, aid)).all().sort((x, y) => x.number - y.number);
  const cls = db.select().from(schema.classPeriods).where(and(eq(schema.classPeriods.teacherId, teacher.id), eq(schema.classPeriods.period, period))).get();
  if (!cls) return new Response("Class not found", { status: 404 });
  const roster = db.select().from(schema.students).where(eq(schema.students.classId, cls.id)).all().sort((x, y) => x.lastName.localeCompare(y.lastName))
    .map((s) => ({ id: s.id, name: `${s.firstName} ${s.lastName}`, period }));
  const bytes = await classSetPdf({ id: a.id, title: a.title, teacher: teacher.name, teacherId: teacher.id, school: school.name, items: items.map((i) => ({ number: i.number, prompt: i.prompt, standardId: i.standardId })) }, roster);
  if (a.status === "draft") db.update(schema.assignments).set({ status: "printed" }).where(eq(schema.assignments.id, a.id)).run();
  return new Response(Buffer.from(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${a.code}-period-${period}-class-set.pdf"` } });
}
