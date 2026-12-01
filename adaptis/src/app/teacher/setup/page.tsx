/** Setup and onboarding, assignment builder, and class-set printing. */
import { getStandards, getTeacherBundle, getUnits } from "@/lib/queries";
import { CURRENT_UNIT, DISTRICT, SCHOOLS } from "@/lib/sample-data";
import { SetupClient } from "./SetupClient";

export const dynamic = "force-dynamic";

export default function SetupPage({ searchParams }: { searchParams: { tab?: string } }) {
  const b = getTeacherBundle();
  return (
    <SetupClient
      tab={(searchParams.tab as "wizard" | "builder" | "print") ?? "wizard"}
      district={DISTRICT} schools={SCHOOLS}
      units={getUnits()} standards={getStandards()} currentUnit={CURRENT_UNIT}
      classes={b.classes.map((c) => ({ period: c.period, students: b.students.filter((s) => s.period === c.period).map((s) => ({ id: s.id, name: s.name })) }))}
      assignments={b.assignments.map((a) => ({ id: a.id, title: a.title, date: a.date, status: a.status, items: b.items.filter((i) => i.assignmentId === a.id).sort((x, y) => x.number - y.number).map((i) => ({ id: i.id, number: i.number, prompt: i.prompt, answerKey: i.answerKey, standardId: i.standardId })) }))}
    />
  );
}
