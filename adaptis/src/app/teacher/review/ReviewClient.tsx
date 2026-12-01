"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card, FlagPill } from "@/components/ui";
import { ScanCrop } from "@/components/ScanCrop";
import { Toast } from "@/components/Modal";
import { pct } from "@/lib/mastery";

export type ReviewCard = {
  id: string; studentId: string; student: string; period: number; assignment: string; number: number; itemCount: number; standardId: string;
  prompt: string; answerKey: string; answerRead: string; aiCorrect: boolean; confidence: number; reason: string; imagePath: string | null;
};

export function ReviewClient({ cards, agreement, reviewedToday }: { cards: ReviewCard[]; agreement: number; reviewedToday: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [last, setLast] = useState<{ key: string; period: number } | null>(null);

  async function act(c: ReviewCard, action: "approve" | "change") {
    setBusy(c.id);
    const res = await fetch(`/api/review/${c.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }) });
    const d = await res.json();
    setBusy(null);
    setLast({ key: `${c.studentId}|${c.standardId}`, period: c.period });
    setToast(d.before !== d.after ? `Gap map updated: ${c.student} · ${c.standardId} ${d.before} → ${d.after}` : `Saved. ${c.student} · ${c.standardId} is ${d.after}`);
    setTimeout(() => setToast(null), 4000);
    router.refresh(); // mastery, gap map and agreement recalculate on the server
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="h1">Review queue</h1><p className="muted">Items graded below 95% confidence. They don&apos;t count toward mastery until you confirm them.</p></div>
        <Card className="min-w-[230px] px-4 py-3">
          <div className="text-[13px] muted">Grading agreement</div>
          <div className="text-[28px] font-semibold text-brand-dark">{pct(agreement, 1)}</div>
          <div className="text-[12.5px] muted">AI grades you left unchanged · target ≥ 95%</div>
        </Card>
      </div>

      {cards.length === 0 && (
        <Card className="mt-4 py-9 text-center">
          <h2 className="h2">All caught up</h2>
          <p className="muted">Every AI grade has been reviewed{reviewedToday ? ` (${reviewedToday} flagged items today)` : ""}.</p>
          <div className="mt-3.5 flex justify-center gap-2">
            <Link className="btn" href={last ? `/teacher/gap-map?period=${last.period}&changed=${encodeURIComponent(last.key)}` : "/teacher/gap-map"}>Open gap map</Link>
            <Link className="btn-primary" href="/teacher/plan">Review tomorrow&apos;s plan</Link>
          </div>
        </Card>
      )}

      {cards.map((c) => (
        <Card key={c.id} className="mt-4">
          <div className="flex flex-wrap justify-between gap-2">
            <div><b>{c.student}</b> <span className="muted">· Period {c.period} · {c.assignment} · Q{c.number} · {c.standardId}</span></div>
            <FlagPill>{pct(c.confidence)} confidence</FlagPill>
          </div>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <div><div className="mb-1.5 text-[12.5px] muted">Scan crop</div><ScanCrop imagePath={c.imagePath} number={c.number} itemCount={c.itemCount} fallback={c.answerRead} /></div>
            <div><div className="mb-1.5 text-[12.5px] muted">Answer key</div>
              <div className="min-h-[84px] rounded-lg border border-rule bg-white p-3"><div className="text-[12.5px]">{c.prompt}</div><div className="mt-1 text-xl font-semibold">{c.answerKey}</div></div></div>
          </div>
          <p className="mt-3">AI read <b>&ldquo;{c.answerRead}&rdquo;</b> and graded it <b className={c.aiCorrect ? "text-brand-dark" : "text-notyet-ink"}>{c.aiCorrect ? "correct" : "incorrect"}</b>. <span className="muted">{c.reason}</span></p>
          <div className="mt-3 flex gap-2">
            <button disabled={busy === c.id} className="btn-primary" onClick={() => act(c, "approve")}>Approve: {c.aiCorrect ? "correct" : "incorrect"}</button>
            <button disabled={busy === c.id} className="btn" onClick={() => act(c, "change")}>Change grade to {c.aiCorrect ? "incorrect" : "correct"}</button>
          </div>
        </Card>
      ))}
      {last && cards.length > 0 && <div className="mt-4"><Link className="btn" href={`/teacher/gap-map?period=${last.period}&changed=${encodeURIComponent(last.key)}`}>See the gap map update →</Link></div>}
      <Toast msg={toast} />
    </>
  );
}
