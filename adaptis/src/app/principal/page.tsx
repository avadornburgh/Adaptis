/** Principal view: one school's grade 6 math pilot. */
import Link from "next/link";
import { Card, Kpi, short, fmtDate } from "@/components/ui";
import { WeeklyBars } from "@/components/charts";
import { LiveCounter } from "@/components/LiveCounter";
import { schoolRollup } from "@/lib/admin";
import { currentStandards } from "@/lib/queries";
import { pct } from "@/lib/mastery";
import { DISTRICT } from "@/lib/sample-data";

export const dynamic = "force-dynamic";

/** Single-hue sequential green: light = few students mastered, dark = most. */
function seq(v: number) {
  const k = Math.max(0, Math.min(1, (v - 0.2) / 0.7)), a = [234, 244, 231], b = [36, 99, 44];
  return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * k)).join(",")})`;
}

export default function Principal() {
  const s = schoolRollup("LMS");
  const stds = currentStandards();
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><div className="muted">{DISTRICT.name}</div><h1 className="h1">{s.school.name} · Principal view</h1><p className="muted">Grade 6 Math pilot · {s.teachers.length} teachers · {s.rows.length} classes · {s.students} students</p></div>
        <LiveCounter initial={s.hours} scope="school" />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Gaps closed since September" value={pct(s.gaps.closed / s.gaps.found)} sub={`${s.gaps.closed} of ${s.gaps.found} identified gaps · target ≥ 50%`} accent="green" />
        <Kpi label="Teacher hours saved" value={s.hours.toFixed(1)} sub={`${s.items.toLocaleString()} items × 1.5 min`} />
        <Kpi label="Grading agreement" value={pct(s.agreement)} sub="AI grades left unchanged · target ≥ 95%" />
        <Kpi label="Assignments processed" value={s.assignmentsProcessed} sub={`this year · ${s.teachers.length} teachers`} />
      </div>

      <Card className="mt-4">
        <div className="flex flex-wrap justify-between"><h3 className="font-semibold">Mastery by class and standard</h3><span className="text-[12.5px] muted">Share of students at Mastered · Unit 1: Ratios &amp; Rates</span></div>
        <table className="mt-2 w-full">
          <thead><tr><th className="th">Class</th><th className="th">Students</th>{stds.map((x) => <th key={x.id} className="th text-center">{short(x.id)}<div className="font-normal">{x.name}</div></th>)}</tr></thead>
          <tbody>
            {s.rows.map((r) => (
              <tr key={`${r.teacherId}-${r.period}`}>
                <td className="td">{r.teacherId === "rivera" ? <Link href={`/teacher/classes/${r.period}`}><b>{r.teacher}</b> · Period {r.period}</Link> : <><b>{r.teacher}</b> · Period {r.period}</>}</td>
                <td className="td">{r.n}</td>
                {r.mastered.map((v, i) => <td key={i} className="td text-center"><span title={`${r.teacher} P${r.period} · ${stds[i].id}: ${pct(v)} mastered`} className="block rounded-md py-1 font-semibold" style={{ background: seq(v), color: v >= 0.52 ? "#fff" : "#2E3A2F" }}>{pct(v)}</span></td>)}
              </tr>
            ))}
            <tr><td className="td font-bold">Grade 6 overall</td><td className="td" />{s.overall.map((v, i) => <td key={i} className="td text-center font-bold">{pct(v)}</td>)}</tr>
          </tbody>
        </table>
        <div className="mt-2 flex items-center gap-3 text-[12.5px] muted">Lighter = fewer students mastered {[0.2, 0.5, 0.8].map((v) => <span key={v}><i className="mr-1 inline-block h-3 w-3 rounded-sm align-[-2px]" style={{ background: seq(v) }} />{pct(v)}</span>)}</div>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="font-semibold">Mastery by standard, grade 6</h3>
          <div className="mb-2 mt-1 flex gap-3 text-[12.5px] muted"><span><i className="mr-1 inline-block h-3 w-3 rounded-sm bg-mastered align-[-2px]" />✓ Mastered</span><span><i className="mr-1 inline-block h-3 w-3 rounded-sm bg-emerging align-[-2px]" />~ Emerging</span><span><i className="mr-1 inline-block h-3 w-3 rounded-sm bg-notyet align-[-2px]" />✕ Not yet</span></div>
          {s.levels.map((l) => { const t = l.M + l.E + l.N || 1; return (
            <div key={l.std.id} className="my-2.5"><div className="mb-1 text-[12.5px]"><b>{short(l.std.id)}</b> <span className="muted">{l.std.name}</span></div>
              <div className="flex h-5 gap-0.5 overflow-hidden rounded-md text-[11px] font-semibold">
                <div className="grid place-items-center bg-mastered text-white" style={{ flex: l.M }}>{Math.round((l.M / t) * 100)}%</div>
                <div className="grid place-items-center bg-emerging" style={{ flex: l.E }}>{Math.round((l.E / t) * 100)}%</div>
                <div className="grid place-items-center bg-notyet text-white" style={{ flex: l.N }}>{l.N / t > 0.06 ? `${Math.round((l.N / t) * 100)}%` : ""}</div>
              </div></div>); })}
        </Card>
        <Card><h3 className="font-semibold">Pages processed per week</h3><WeeklyBars data={s.weekly.map((w) => ({ label: fmtDate(w.week), pages: w.pages }))} /></Card>
      </div>

      <Card className="mt-4">
        <h3 className="mb-2 font-semibold">Teachers</h3>
        <table className="w-full"><thead><tr>{["Teacher", "Classes", "Items graded", "Hours saved", "Agreement", "Gaps closed"].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody>{s.teachers.map((t) => <tr key={t.id}><td className="td font-semibold">{t.name}</td><td className="td">{t.classes}</td><td className="td">{t.items.toLocaleString()}</td><td className="td">{t.hours.toFixed(1)}</td><td className="td">{pct(t.agreement)}</td><td className="td">{pct(t.gaps.rate)}</td></tr>)}</tbody></table>
        <div className="mt-4"><a className="btn-primary" href="/api/report/board">Board progress report (PDF)</a></div>
      </Card>
    </>
  );
}
