/** Next-morning plan for one class period. */
import { getTeacherBundle } from "@/lib/queries";
import { getPlan, type PlanContent } from "@/lib/plan";
import { hasClaude } from "@/lib/claude";
import { PlanClient } from "./PlanClient";

export const dynamic = "force-dynamic";

export default function PlanPage({ searchParams }: { searchParams: { period?: string } }) {
  const b = getTeacherBundle();
  const period = Number(searchParams.period ?? 3);
  const row = getPlan(period);
  // Plans saved in an older format are redrafted automatically
  const plan = row && "summary" in JSON.parse(row.content) ? row : undefined;
  return (
    <PlanClient
      key={`${period}-${plan?.updatedAt ?? "none"}`}
      periods={b.classes.map((c) => c.period)}
      period={period}
      live={hasClaude()}
      plan={plan ? { id: plan.id, status: plan.status, source: plan.source, approvedAt: plan.approvedAt, content: JSON.parse(plan.content) as PlanContent } : null}
    />
  );
}
