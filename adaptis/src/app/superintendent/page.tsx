/** Superintendent view: district roll-up and progress toward the pilot targets. */
import Link from "next/link";
import { Card, MasteryPill, short } from "@/components/ui";
import { LiveCounter } from "@/components/LiveCounter";
import { districtRollup } from "@/lib/admin";
import { currentStandards } from "@/lib/queries";
import { pct } from "@/lib/mastery";

export const dynamic = "force-dynamic";

export default function Superintendent() {
  const d = districtRollup();
  const targets: [string, number, number, string][] = [
    ["Identified gaps closed", d.gaps.rate, 0.5, `${d.gaps.closed} of ${d.gaps.found} gaps`],
    ["Reduction in grading time", d.timeCut, 0.25, "teacher review time vs. hand grading"],
    ["Grading agreement", d.agreement, 0.95, "AI grades teachers left unchanged"],
  ];
  const stds = currentStandards();
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><div className="muted">New York · Grade 6 Math pilot · {d.schools.length} schools</div><h1 className="h1">{d.district.name}</h1><p className="muted">Superintendent view · {d.teachers} teachers · {d.students} students</p></div>
        <LiveCounter initial={d.hours} scope="district" />
      </div>
      <h2 className="h2 mt-5">Progress toward pilot targets</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {targets.map(([label, v, t, sub]) => (
          <Card key={label}>
            <div className="flex justify-between gap-2"><span className="text-[13px] muted">{label}</span><MasteryPill level={v >= t ? "M" : "E"} text={v >= t ? "Target met" : "In progress"} /></div>
            <div className="my-1 text-[30px] font-semibold">{pct(v)}</div>
            <div className="relative h-3 rounded-lg bg-[#e3eee1]"><div className="absolute inset-y-0 left-0 rounded-lg bg-brand-dark" style={{ width: `${Math.min(v, 1) * 100}%` }} /><div title={`Target ${pct(t)}`} className="absolute -bottom-1 -top-1 w-0.5 bg-ink" style={{ left: `${t * 100}%` }} /></div>
            <div className="mt-2 text-[12.5px] muted">Target ≥ {pct(t)} · {sub}</div>
          </Card>
        ))}
      </div>
      <Card className="mt-4">
        <h3 className="mb-2 font-semibold">Schools</h3>
        <table className="w-full"><thead><tr>{["School", "Teachers", "Students", "Items graded", "Hours saved", "Gaps closed", "Agreement"].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody>{d.schools.map((s) => (
            <tr key={s.school.id}><td className="td font-semibold">{s.school.id === "LMS" ? <Link href="/principal">{s.school.name}</Link> : s.school.name}</td><td className="td">{s.teachers.length}</td><td className="td">{s.students}</td><td className="td">{s.items.toLocaleString()}</td><td className="td">{s.hours.toFixed(1)}</td><td className="td">{pct(s.gaps.closed / s.gaps.found)}</td><td className="td">{pct(s.agreement)}</td></tr>
          ))}</tbody></table>
      </Card>
      <Card className="mt-4">
        <div className="flex justify-between"><h3 className="font-semibold">Mastery by standard, by school</h3><span className="text-[12.5px] muted">Share of students at Mastered</span></div>
        <table className="mt-2 w-full"><thead><tr><th className="th">Standard</th>{d.schools.map((s) => <th key={s.school.id} className="th">{s.school.name}</th>)}</tr></thead>
          <tbody>{stds.map((x, i) => (
            <tr key={x.id}><td className="td"><b>{short(x.id)}</b> <span className="muted">{x.name}</span></td>
              {d.schools.map((s) => <td key={s.school.id} className="td"><div className="flex items-center gap-2"><div className="h-2 w-40 overflow-hidden rounded bg-[#e3eee1]"><div className="h-full bg-brand-dark" style={{ width: `${s.overall[i] * 100}%` }} /></div>{pct(s.overall[i])}</div></td>)}</tr>
          ))}</tbody></table>
      </Card>
      <div className="mt-4"><a className="btn-primary" href="/api/report/board">One-page board report (PDF)</a></div>
    </>
  );
}
