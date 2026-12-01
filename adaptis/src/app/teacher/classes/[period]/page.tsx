/** One class period: overview, standards breakdown, and student list. */
import Link from "next/link";
import { notFound } from "next/navigation";
import { Bar, Card, Crumbs, Kpi, MasteryPill, short } from "@/components/ui";
import { ScoreDistribution } from "@/components/charts";
import { classStats, currentStandards, getTeacherBundle, studentAverage, studentMastery } from "@/lib/queries";
import { pct } from "@/lib/mastery";

export const dynamic = "force-dynamic";

export default function ClassPage({ params, searchParams }: { params: { period: string }; searchParams: { tab?: string } }) {
  const period = Number(params.period);
  const b = getTeacherBundle();
  if (!b.classes.some((c) => c.period === period)) notFound();
  const st = classStats(b, period);
  const school = classStats(b, "all");
  const tab = searchParams.tab ?? "overview";
  const weakest = [...st.byStd].sort((a, c) => a.avg - c.avg);
  const diff = Math.round((st.avg - school.avg) * 100);

  return (
    <>
      <Crumbs items={[["Classes", "/teacher/classes"], [`Period ${period}`]]} />
      <h1 className="h1">Period {period} · Math 6</h1>
      <p className="muted">Ms. Rivera · {st.studs.length} students · Unit 1: Ratios &amp; rates · Pacing guide weeks 1 to 6</p>
      <div className="mt-3.5 flex flex-wrap gap-2">
        <a className="btn" href={`/api/report/class?period=${period}`}>Export report (PDF)</a>
        <Link className="btn" href={`/teacher/plan?period=${period}`}>Plan small groups</Link>
        <Link className="btn" href={`/teacher/gap-map?period=${period}`}>Open gap map</Link>
      </div>
      <div className="mb-5 mt-4 flex gap-2 border-b border-rule">
        {[["overview", "Class overview"], ["standards", "Standards"], ["students", "Students"]].map(([k, l]) => (
          <Link key={k} href={`?tab=${k}`} className={`rounded-t-xl border border-b-0 border-rule bg-white px-4 py-2 ${tab === k ? "font-semibold shadow-[inset_0_-2px_0_#24632C]" : "muted"}`}>{l}</Link>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Kpi label="Class average" value={pct(st.avg)} sub={`${diff >= 0 ? "+" : ""}${diff} pts vs grade 6 average`} />
            <Kpi label="On pace" value={pct(st.onPacePct)} sub={`${st.onPace} of ${st.studs.length} students`} accent="green" />
            <Kpi label="Flagged" value={st.flaggedStudents} sub="2+ standards at Not yet" accent={st.flaggedStudents ? "red" : undefined} />
            <Kpi label="Grading" value={`${st.studs.length} of ${st.studs.length}`} sub={`scanned · ${st.pending} to review`} />
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <Card><h3 className="font-semibold">Score distribution</h3><p className="mb-2 text-[12.5px] muted">Students by Ratios &amp; Rates Quiz score</p><ScoreDistribution scores={st.quizScores} /></Card>
            <Card>
              <h3 className="font-semibold">Benchmarks</h3><p className="mb-3 text-[12.5px] muted">Ratios &amp; Rates Quiz average · sample comparison data</p>
              {[["This class", st.quizAvg, "#24632C"], ["School, grade 6 average", school.quizAvg, "#86B97E"], ["Same unit last year", 0.68, "#B5D7AE"]].map(([l, v, c]) => (
                <div key={l as string} className="my-3"><div className="flex justify-between text-[12.5px]"><span>{l}</span><b>{pct(v as number)}</b></div><div className="mt-1"><Bar value={v as number} color={c as string} /></div></div>
              ))}
            </Card>
          </div>
          <Card className="mt-4">
            <div className="flex justify-between"><h3 className="font-semibold">Weakest standards</h3><Link className="btn btn-sm" href="?tab=standards">See all standards</Link></div>
            {weakest.slice(0, 3).map((s) => (
              <div key={s.std.id} className="flex items-center gap-4 border-t border-[#e6ece6] py-3 first-of-type:border-0">
                <div className="flex-1"><div className="font-semibold">{s.std.name}</div><div className="text-[12.5px] muted">{s.std.id}</div></div>
                <div className="w-64"><Bar value={s.avg} color={s.avg < 0.73 ? "#D9A441" : "#86B97E"} /></div>
                <div className="w-44 text-right text-[12.5px] muted">{pct(s.avg)} · {s.below} not yet mastered</div>
              </div>
            ))}
          </Card>
        </>
      )}

      {tab === "standards" && (
        <Card>
          <table className="w-full">
            <thead><tr><th className="th">Standard</th><th className="th">Avg correct</th><th className="th w-[44%]">Students by mastery</th><th className="th"></th></tr></thead>
            <tbody>{st.byStd.map((s) => (
              <tr key={s.std.id}>
                <td className="td"><b>{s.std.id}</b><div className="text-[12.5px] muted">{s.std.name}</div></td>
                <td className="td">{pct(s.avg)}</td>
                <td className="td"><div className="flex h-6 gap-0.5 overflow-hidden rounded-md text-[11.5px] font-semibold">
                  {([["M", s.M, "bg-mastered text-white"], ["E", s.E, "bg-emerging text-[#3d2a05]"], ["N", s.N, "bg-notyet text-white"]] as const).map(([k, v, cls]) => v ? <div key={k} title={`${k === "M" ? "Mastered" : k === "E" ? "Emerging" : "Not yet"}: ${v}`} className={`grid place-items-center ${cls}`} style={{ flex: v }}>{k === "M" ? "✓" : k === "E" ? "~" : "✕"} {v}</div> : null)}
                </div></td>
                <td className="td"><Link className="btn btn-sm" href={`/teacher/gap-map?period=${period}&std=${encodeURIComponent(s.std.id)}`}>Gap map</Link></td>
              </tr>
            ))}</tbody>
          </table>
        </Card>
      )}

      {tab === "students" && (
        <Card className="px-3 py-2">
          <table className="w-full">
            <thead><tr><th className="th">Student</th><th className="th">Average</th>{currentStandards().map((s) => <th key={s.id} className="th">{short(s.id)}</th>)}</tr></thead>
            <tbody>{st.studs.map((s) => (
              <tr key={s.id} className="hover:bg-[#f5f9f4]">
                <td className="td"><Link href={`/teacher/students/${s.id}`} className="font-semibold">{s.name}</Link></td>
                <td className="td">{pct(studentAverage(b, s.id))}</td>
                {currentStandards().map((x) => { const m = studentMastery(b, s.id, x.id); return <td key={x.id} className="td"><MasteryPill level={m.level} text={m.level === "none" ? "–" : pct(m.pct)} /></td>; })}
              </tr>
            ))}</tbody>
          </table>
        </Card>
      )}
    </>
  );
}
