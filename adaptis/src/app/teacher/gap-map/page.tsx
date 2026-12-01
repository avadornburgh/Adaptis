/** Gap map: students (rows) × standards in the current unit (columns), colored by mastery. */
import { getTeacherBundle, classStats, currentStandards, studentMastery } from "@/lib/queries";
import { GapMapClient } from "./GapMapClient";

export const dynamic = "force-dynamic";

export default function GapMap({ searchParams }: { searchParams: { period?: string; std?: string; changed?: string } }) {
  const b = getTeacherBundle();
  const period = searchParams.period && searchParams.period !== "all" ? Number(searchParams.period) : "all";
  const st = classStats(b, period);
  const stds = currentStandards();
  return (
    <GapMapClient
      periods={b.classes.map((c) => c.period)}
      period={period}
      highlight={searchParams.std ?? null}
      changed={searchParams.changed ?? null}
      standards={stds.map((s) => ({ id: s.id, name: s.name, mastered: st.byStd.find((x) => x.std.id === s.id)!.M }))}
      rows={st.studs.map((s) => ({ id: s.id, name: s.name, period: s.period, cells: stds.map((x) => studentMastery(b, s.id, x.id)) }))}
    />
  );
}
