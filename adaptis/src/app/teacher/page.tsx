/** Teacher home: today's summary, plan status, KPIs, and classes. */
import Link from "next/link";
import { Bar, Card, Kpi, MasteryPill, fmtDate } from "@/components/ui";
import { classStats, getTeacherBundle, slipped, teacherSummary } from "@/lib/queries";
import { counts, hoursSaved, pct } from "@/lib/mastery";
import { DEMO_TODAY, TOMORROW_LESSON } from "@/lib/sample-data";
import { getPlan } from "@/lib/plan";
import { SlippedButton } from "./SlippedButton";

export const dynamic = "force-dynamic";

export default function TeacherHome() {
  const b = getTeacherBundle();
  const all = classStats(b, "all");
  const sl = slipped(b);
  const sum = teacherSummary(b);
  const pending = b.graded.filter((g) => !counts(g)).length;
  const exit = b.assignments.find((a) => a.code === "A7")!;
  const exitGraded = b.graded.some((g) => g.assignmentId === exit.id);
  const lastAssignment = exitGraded ? exit.id : b.assignments.find((a) => a.code === "A6")!.id;
  const overnight = b.graded.filter((g) => g.assignmentId === lastAssignment).length;
  const thisWeek = b.graded.filter((g) => b.assignments.find((a) => a.id === g.assignmentId)?.week === "2026-10-12").length;
  const periods = b.classes.map((c) => ({ c, st: classStats(b, c.period) }));
  const gapCount = periods.reduce((a, p) => a + p.st.gaps.length, 0);
  const approvedPlans = b.classes.filter((c) => getPlan(c.period)?.status === "Approved").length;

  const slippedRows = sl.who.map((s) => ({ id: s.id, name: s.name, period: s.period }));

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><div className="muted">{fmtDate(DEMO_TODAY, { weekday: "long", month: "long", day: "numeric" })}</div><h1 className="h1">Good morning, Ms. Rivera</h1></div>
        <Link href="/teacher/scan" className="btn">Scan work</Link>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Card tone="hero">
          <h2 className="h2 mb-1 text-brand-dark">{sl.who.length} students slipped on {sl.std.id} yesterday</h2>
          <p className="muted">{sl.std.name}: had 85% or more right before, but half or less on yesterday&apos;s Ratios &amp; Rates Quiz.</p>
          <div className="mt-3.5 flex gap-2"><SlippedButton std={sl.std.id} rows={slippedRows} /><Link className="btn btn-sm" href={`/teacher/gap-map?std=${encodeURIComponent(sl.std.id)}`}>Open gap map</Link></div>
        </Card>
        <Card tone="hero">
          <h2 className="h2 mb-1 text-brand-dark">{approvedPlans ? `${approvedPlans} of ${b.classes.length} plans approved for tomorrow` : "Next-morning plans ready to draft"}</h2>
          <p className="muted">{fmtDate(TOMORROW_LESSON.date, { weekday: "short", month: "short", day: "numeric" })} · {TOMORROW_LESSON.title}. 10-minute reteach, small groups, and practice sets by gap.</p>
          <div className="mt-3.5"><Link className="btn btn-sm" href="/teacher/plan">Review plan</Link></div>
        </Card>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="On pace" value={pct(all.onPacePct)} sub={`${all.onPace} of ${all.studs.length} students ≥ 70%`} accent="green" />
        <Kpi label="Gaps flagged" value={gapCount} sub="standards under 73% by class" />
        <Kpi label="Graded overnight" value={overnight} sub="items, AI-graded" />
        <Kpi label="To review" value={pending} sub={pending ? <Link href="/teacher/review" className="underline">Open review queue →</Link> : "All caught up"} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card>
          <div className="flex justify-between"><h2 className="h2">Your classes</h2><Link href="/teacher/classes" className="text-[13px] text-brand-dark">View all</Link></div>
          {periods.map(({ c, st }) => (
            <Link key={c.id} href={`/teacher/classes/${c.period}`} className="flex items-center gap-4 border-t border-[#e6ece6] py-3 first-of-type:border-0 hover:bg-[#f8fbf7]">
              <div className="flex-1"><div className="font-semibold">Period {c.period} · Math 6</div><div className="text-[12.5px] muted">{st.studs.length} students</div></div>
              <div className="w-48"><Bar value={st.onPacePct} color={st.onPacePct >= 0.8 ? "#67B860" : st.onPacePct >= 0.7 ? "#8DBA7F" : "#C0604D"} /><div className="mt-1 text-[12.5px] muted">{pct(st.onPacePct)} on pace</div></div>
              <div className="w-24 text-right">{st.gaps.length ? <MasteryPill level={st.gaps.length > 1 ? "N" : "E"} text={`${st.gaps.length} gap${st.gaps.length > 1 ? "s" : ""}`} /> : <MasteryPill level="M" text="On track" />}</div>
            </Link>
          ))}
        </Card>
        <Card>
          <h2 className="h2">Time given back</h2>
          <div className="text-[28px] font-semibold text-brand-dark">{hoursSaved(thisWeek).toFixed(1)} hrs</div>
          <div className="text-[12.5px] muted">saved this week · {thisWeek} items × 1.5 min</div>
          <div className="mt-4 text-[13px] muted">Since September</div><div className="text-[22px] font-semibold">{sum.hours.toFixed(1)} hrs</div>
          <div className="mt-4 text-[13px] muted">Grading agreement</div><div className="text-[22px] font-semibold">{pct(sum.agreement)}</div>
          <div className="text-[12.5px] muted">AI grades you left unchanged · target ≥ 95%</div>
        </Card>
      </div>
    </>
  );
}
