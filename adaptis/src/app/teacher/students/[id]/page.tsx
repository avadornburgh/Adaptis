/** Student profile: mastery across all standards, trend over time, recent work. */
import { notFound } from "next/navigation";
import { Card, Crumbs, FlagPill, MasteryPill, fmtDate, short } from "@/components/ui";
import { TrendLine } from "@/components/charts";
import { getStandards, getTeacherBundle, getUnits, studentAverage, studentMastery } from "@/lib/queries";
import { LEVEL_NAME, counts, pct } from "@/lib/mastery";

export const dynamic = "force-dynamic";

export default function StudentPage({ params }: { params: { id: string } }) {
  const b = getTeacherBundle();
  const s = b.students.find((x) => x.id === params.id);
  if (!s) notFound();
  const mine = b.byStudent.get(s.id) ?? [];
  const work = b.assignments.map((a) => {
    const its = mine.filter((g) => g.assignmentId === a.id);
    const used = its.filter(counts);
    return { a, its, used, pct: used.length ? used.filter((g) => g.correct).length / used.length : null };
  }).filter((w) => w.its.length);
  const units = getUnits(), stds = getStandards();

  return (
    <>
      <Crumbs items={[["Classes", "/teacher/classes"], [`Period ${s.period}`, `/teacher/classes/${s.period}`], [s.name]]} />
      <div className="flex items-center gap-4">
        <span className="grid h-13 w-13 place-items-center rounded-full bg-brand-pale p-3 text-lg font-semibold text-brand-dark">{s.firstName[0]}{s.lastName[0]}</span>
        <div><h1 className="h1">{s.name}</h1><p className="muted">Period {s.period} · Math 6 · Student ID {s.id} · Overall {pct(studentAverage(b, s.id))}</p></div>
      </div>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="font-semibold">Trend over time</h3><p className="mb-2 text-[12.5px] muted">Percent correct on each graded assignment</p>
          <TrendLine data={work.filter((w) => w.pct != null).map((w) => ({ label: fmtDate(w.a.date), title: w.a.title, pct: w.pct! }))} />
        </Card>
        <Card>
          <h3 className="font-semibold">Mastery by standard</h3>
          {units.map((u) => (
            <div key={u.number}>
              <div className="mb-1 mt-3 text-[12.5px] font-semibold muted">Unit {u.number}: {u.name}{u.number > 1 ? " · not taught yet" : ""}</div>
              {stds.filter((x) => x.unit === u.number).map((x) => {
                const m = studentMastery(b, s.id, x.id);
                return (
                  <div key={x.id} className="flex items-center justify-between border-t border-[#eef2ee] py-1.5">
                    <span><b>{short(x.id)}</b> <span className="muted">{x.name}</span></span>
                    <MasteryPill level={m.level} text={m.level === "none" ? "No data" : `${LEVEL_NAME[m.level]} · ${pct(m.pct)}`} />
                  </div>
                );
              })}
            </div>
          ))}
        </Card>
      </div>
      <Card className="mt-4">
        <h3 className="mb-2 font-semibold">Recent work</h3>
        <table className="w-full">
          <thead><tr>{["Assignment", "Score", "Percent", "Standards", ""].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody>{[...work].reverse().map((w) => (
            <tr key={w.a.id}>
              <td className="td"><b>{w.a.title}</b><div className="text-[12.5px] muted">{fmtDate(w.a.date)}</div></td>
              <td className="td">{w.used.filter((g) => g.correct).length} / {w.used.length}</td>
              <td className="td">{pct(w.pct)}</td>
              <td className="td">{[...new Set(w.its.map((g) => short(g.standardId)))].map((t) => <span key={t} className="mr-1 rounded-full bg-[#f0f4ef] px-2 py-0.5 text-[12.5px]">{t}</span>)}</td>
              <td className="td">{w.its.some((g) => !counts(g)) && <FlagPill>Needs check</FlagPill>}</td>
            </tr>
          ))}</tbody>
        </table>
      </Card>
    </>
  );
}
