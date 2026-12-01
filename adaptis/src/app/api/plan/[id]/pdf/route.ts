/** GET: the plan as a PDF. */
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { planPdf } from "@/lib/pdf";
import type { PlanContent } from "@/lib/plan";

export const runtime = "nodejs";
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const plan = db.select().from(schema.lessonPlans).where(eq(schema.lessonPlans.id, params.id)).get();
  if (!plan) return new Response("Not found", { status: 404 });
  const period = Number(plan.classId.split("-")[1]);
  const bytes = await planPdf({ period, teacher: "Ms. Rivera", status: plan.status }, JSON.parse(plan.content) as PlanContent);
  return new Response(Buffer.from(bytes), { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="adaptis-plan-period-${period}.pdf"` } });
}
