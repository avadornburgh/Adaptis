/** All of the teacher's class periods. */
import Link from "next/link";
import { MasteryPill } from "@/components/ui";
import { classStats, getTeacherBundle } from "@/lib/queries";
import { pct } from "@/lib/mastery";

export const dynamic = "force-dynamic";

export default function Classes() {
  const b = getTeacherBundle();
  return (
    <>
      <h1 className="h1">Classes</h1>
      <p className="muted">Unit 1: Ratios &amp; Rates · Pacing guide weeks 1 to 6</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {b.classes.map((c) => {
          const st = classStats(b, c.period);
          return (
            <Link key={c.id} href={`/teacher/classes/${c.period}`} className="card hover:border-brand-muted">
              <div className="flex justify-between">
                <div><h2 className="text-[17px] font-semibold">Period {c.period} · Math 6</h2><div className="text-[12.5px] muted">{st.studs.length} students</div></div>
                {st.gaps.length ? <MasteryPill level={st.gaps.length > 1 ? "N" : "E"} text={`${st.gaps.length} gap${st.gaps.length > 1 ? "s" : ""}`} /> : <MasteryPill level="M" text="On track" />}
              </div>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {[["Average", pct(st.avg)], ["On pace", pct(st.onPacePct)], ["To review", st.pending]].map(([l, v]) => (
                  <div key={l as string}><div className="text-[13px] muted">{l}</div><div className="text-[22px] font-semibold">{v}</div></div>
                ))}
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
