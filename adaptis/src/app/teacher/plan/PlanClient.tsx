"use client";
/**
 * Next-morning plan page: header with actions, the 10-minute reteach (editable),
 * "why this plan", open gaps, small groups by gap, and practice sets.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Card, MasteryPill, fmtDate } from "@/components/ui";
import { Toast } from "@/components/Modal";
import type { PlanContent } from "@/lib/plan";

type Plan = { id: string; status: "Draft" | "Approved"; source: "claude" | "template"; approvedAt: string | null; content: PlanContent };

const CardHead = ({ title, sub, action }: { title: string; sub?: React.ReactNode; action?: React.ReactNode }) => (
  <div className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4">
    <div className="min-w-0 flex-1"><h3 className="text-[16px] font-semibold">{title}</h3>{sub && <div className="text-[13px] muted">{sub}</div>}</div>
    {action}
  </div>
);

export function PlanClient({ periods, period, plan: initial, live }: { periods: number[]; period: number; plan: Plan | null; live: boolean }) {
  const router = useRouter();
  const [plan, setPlan] = useState<Plan | null>(initial);
  const [text, setText] = useState(initial?.content.reteach.text ?? "");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const started = useRef(false);
  const dirty = !!plan && text !== plan.content.reteach.text;
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 3500); };

  async function draft() {
    setBusy(true);
    const r = await fetch("/api/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ period }) });
    const d = await r.json();
    setBusy(false);
    setPlan({ id: d.id, status: "Draft", source: d.source, approvedAt: null, content: d.content });
    setText(d.content.reteach.text);
    flash(d.error ?? "Drafted from last night's grading");
  }
  // Draft automatically the first time a period's plan is opened
  useEffect(() => { if (!initial && !started.current) { started.current = true; draft(); } }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function save(): Promise<Plan> {
    const content = { ...plan!.content, reteach: { ...plan!.content.reteach, text } };
    await fetch(`/api/plan/${plan!.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content }) });
    const next: Plan = { ...plan!, content, status: "Draft", approvedAt: null };
    setPlan(next);
    return next;
  }
  async function onSave() {
    const was = plan!.status;
    await save();
    flash(was === "Approved" ? "Saved. Edited after approval, so the plan is back to Draft." : "Changes saved");
  }
  async function setStatus(status: "Draft" | "Approved") {
    const p = dirty ? await save() : plan!;
    const r = await fetch(`/api/plan/${p.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    const d = await r.json();
    setPlan({ ...p, status, approvedAt: d.approvedAt });
    if (status === "Approved") flash(`Period ${period} plan approved for ${fmtDate(p.content.lesson.date, { weekday: "short", month: "short", day: "numeric" })}`);
    router.refresh();
  }

  const c = plan?.content;
  return (
    <>
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 xl:flex-nowrap">
        <div className="min-w-0">
          <div className="text-[13px] font-semibold uppercase tracking-wider text-brand-muted">Tomorrow · {fmtDate(c?.lesson.date ?? "2026-10-16", { weekday: "long", month: "long", day: "numeric" })}</div>
          <h1 className="mt-1 text-[34px] font-semibold leading-tight">Next-morning plan</h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-2.5 text-[15px] muted">
            {c ? `Unit 1 · ${c.lesson.title.replace(" · ", ": ")}` : "Unit 1 · Ratios & Rates"}
            <select aria-label="Class period" className="btn btn-sm font-medium" value={period} onChange={(e) => router.push(`/teacher/plan?period=${e.target.value}`)}>
              {periods.map((p) => <option key={p} value={p}>Period {p}</option>)}
            </select>
          </div>
        </div>
        {plan && (
          <div className="flex flex-none flex-wrap items-center gap-2.5">
            <span className={`rounded-lg px-3 py-1.5 text-[13px] font-bold ${plan.status === "Approved" ? "bg-brand-pale text-brand-dark" : "bg-emerging-bg text-emerging-ink"}`}>{plan.status === "Approved" ? "✓ Approved" : "Draft"}</span>
            <button className="btn" disabled={busy} onClick={draft}>✦ {busy ? "Drafting…" : "Draft with Adaptis"}</button>
            <a className="btn" href={`/api/plan/${plan.id}/pdf`}>⤓ Export PDF</a>
            {plan.status === "Approved"
              ? <button className="btn" onClick={() => setStatus("Draft")}>Reopen</button>
              : <button className="btn-primary" onClick={() => setStatus("Approved")}>✓ Approve plan</button>}
          </div>
        )}
      </div>

      {!c ? (
        <Card className="mt-6 py-10 text-center"><h2 className="h2">{live ? "Adaptis is drafting tomorrow's plan with Claude…" : "Drafting tomorrow's plan…"}</h2></Card>
      ) : (
        <>
          <div className="mt-6 grid items-start gap-4 xl:grid-cols-[2fr_1fr]">
            <div className="grid gap-4">
              {/* Reteach */}
              <div className="card p-0">
                <CardHead title="10-minute whole-class reteach"
                  sub={<>Focus standard <code className="text-ink">{c.reteach.standardId}</code> · {c.reteach.standardDescription}</>}
                  action={<button className="btn btn-sm flex-none" disabled={!dirty} onClick={onSave}>Save changes</button>} />
                <div className="px-5 py-4">
                  <div className="rounded-xl bg-[#f3f5f1] px-4 py-3.5 text-[15px]">{c.summary}</div>
                  <textarea aria-label="Reteach plan" value={text} onChange={(e) => setText(e.target.value)}
                    className="mt-3.5 min-h-[240px] w-full resize-y rounded-xl border border-rule bg-white px-4 py-3.5 text-[15px] leading-relaxed focus:border-brand focus:outline-none" />
                  <div className="mt-1.5 text-[12.5px] muted">
                    Edit anything. Nothing reaches a student until you approve it.
                    {plan!.approvedAt && ` · Approved by Ms. Rivera ${new Date(plan!.approvedAt).toLocaleString()}`}
                    {plan!.source === "claude" && " · Drafted by Claude"}
                  </div>
                </div>
              </div>

              {/* Small groups */}
              <div className="card p-0">
                <CardHead title="Small groups by gap" sub="Grouped from the items students actually missed" />
                {c.groups.map((g) => (
                  <div key={g.label} className="border-b border-rule px-5 py-4 last:border-0">
                    <div><b className="text-[16px]">{g.label} · {g.name}</b> <span className="muted">· {g.focus}</span></div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {g.students.map((s) => <Link key={s.id} href={`/teacher/students/${s.id}`} className="rounded-full bg-[#f1f3ef] px-3 py-1 text-[14px] hover:bg-brand-pale">{s.name}</Link>)}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid gap-4">
              {/* Why this plan */}
              <Card tone="hero">
                <div className="text-[13px] font-semibold uppercase tracking-wider text-brand-muted">Why this plan</div>
                <div className="mt-1.5 text-[22px] font-bold leading-snug text-brand-dark">{c.why.headline}</div>
                <div className="mt-1 text-brand-dark">{c.why.detail}</div>
              </Card>
              {/* Open gaps */}
              <div className="card p-0">
                <CardHead title="Open gaps" sub="Students below 50% on a standard" />
                {c.openGaps.length ? c.openGaps.map((g) => (
                  <Link key={g.standardId} href={`/teacher/gap-map?period=${period}&std=${encodeURIComponent(g.standardId)}`} className="flex items-center justify-between border-b border-[#e6ece6] px-5 py-3 last:border-0 hover:bg-[#f7faf6]">
                    <div><code>{g.standardId}</code><div className="muted">{g.name}</div></div>
                    <MasteryPill level="N" text={`${g.students} student${g.students === 1 ? "" : "s"}`} />
                  </Link>
                )) : <div className="px-5 py-4 muted">No students below 50% on any standard.</div>}
              </div>
            </div>
          </div>

          {/* Practice sets */}
          <div className={`mt-4 grid gap-4 md:grid-cols-2 ${c.practiceSets.length > 2 ? "xl:grid-cols-3" : ""}`}>
            {c.practiceSets.map((ps) => (
              <div key={ps.standardId} className="card p-0">
                <CardHead title={ps.title} sub={<code className="text-brand-dark">{ps.standardId}</code>} />
                <ol className="list-decimal space-y-2 py-3 pl-10 pr-5 text-[14.5px]">{ps.problems.map((p, i) => <li key={i}>{p.q}</li>)}</ol>
                <details className="px-5 pb-4"><summary className="cursor-pointer text-[12.5px] muted">Answer key</summary>
                  <ol className="mt-1.5 list-decimal pl-5 text-[12.5px]">{ps.problems.map((p, i) => <li key={i}>{p.a}</li>)}</ol></details>
              </div>
            ))}
          </div>
        </>
      )}
      <Toast msg={toast} />
    </>
  );
}
