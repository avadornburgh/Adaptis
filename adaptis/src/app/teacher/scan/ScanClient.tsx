"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Card, FlagPill } from "@/components/ui";
import { pct } from "@/lib/mastery";
import type { Job } from "@/lib/grading";

export function ScanClient({ live, model }: { live: boolean; model: string }) {
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  async function start(req: Promise<Response>) {
    setError(null);
    const res = await req;
    if (!res.ok) { setError((await res.json()).error ?? "Upload failed"); return; }
    const { jobId } = await res.json();
    timer.current = setInterval(async () => {
      const j: Job = await (await fetch(`/api/scan/${jobId}`)).json();
      setJob(j);
      if (j.status === "done") clearInterval(timer.current);
    }, 400);
  }
  useEffect(() => () => clearInterval(timer.current), []);

  const upload = (files: FileList | File[]) => {
    const fd = new FormData();
    [...files].forEach((f) => fd.append("files", f));
    start(fetch("/api/scan", { method: "POST", body: fd }));
  };

  const modeNote = live
    ? <>Live grading is on: each page is sent to Claude (<code>{model}</code>) with the answer key.</>
    : <>No API key set: pages are graded with stored sample results. Add <code>ANTHROPIC_API_KEY</code> to <code>.env</code> to grade with Claude.</>;

  if (!job) return (
    <>
      <h1 className="h1">Scan and grade</h1>
      <p className="muted">Upload the class set from the school copier. Adaptis reads each page&apos;s QR code, sorts it to the right student, and grades it against your answer key.</p>
      <div className="mt-5 grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Card>
          <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files); }}
            className={`rounded-2xl border-2 border-dashed p-8 text-center ${over ? "border-brand bg-[#f3faf2]" : "border-rule"}`}>
            <div className="text-base font-semibold">Drop scanned pages here</div>
            <div className="mb-3.5 mt-1 text-[12.5px] muted">PNG, JPG, or a multi-page PDF from the copier</div>
            <label className="btn cursor-pointer">Choose files<input type="file" multiple accept="image/png,image/jpeg,image/webp,application/pdf" className="hidden" onChange={(e) => e.target.files && upload(e.target.files)} /></label>
            <label className="btn ml-2 cursor-pointer md:hidden">Take photo<input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => e.target.files && upload(e.target.files)} /></label>
          </div>
          <div className="my-4 text-center muted">or</div>
          <div className="text-center"><button className="btn-primary" onClick={() => start(fetch("/api/scan/sample", { method: "POST" }))}>Use sample scans · Period 3, Exit Ticket 7 (28 pages)</button></div>
          {error && <p className="mt-3 text-notyet-ink">{error}</p>}
          <p className="mt-3 text-[12.5px] muted">{modeNote}</p>
        </Card>
        <Card>
          <h3 className="mb-2 font-semibold">Sample scans included</h3>
          <div className="grid grid-cols-3 gap-2">
            {["jordan-bailey", "amaya-torres", "liam-chen"].map((n) => <img key={n} src={`/samples/scan-${n}.png`} alt={`Sample scan: ${n}`} className="rounded border border-rule" />)}
          </div>
          <p className="mt-2 text-[12.5px] muted">Jordan&apos;s answer to question 2 is messy on purpose, so you can see how Adaptis flags it for a teacher check.</p>
        </Card>
      </div>
    </>
  );

  const flagged = job.results.flatMap((r) => r.items).filter((i) => i.flagged).length;
  const withImages = job.results.filter((r) => r.imagePath && r.status === "graded");
  const problems = job.results.filter((r) => r.status !== "graded");
  const graded = job.results.filter((r) => r.status === "graded").sort((a, b) => (a.studentName ?? "").localeCompare(b.studentName ?? ""));

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="h1">{job.status === "running" ? `Grading ${job.done} of ${job.total} pages…` : `Graded ${graded.length} pages`}</h1>
          <p className="muted">{job.mode === "claude" ? "Graded by Claude" : "Graded with stored sample results"} · {flagged} item{flagged === 1 ? "" : "s"} flagged for your check</p>
        </div>
        {job.status === "done" && <div className="flex gap-2"><Link className="btn-primary" href="/teacher/review">Review flagged items</Link><Link className="btn" href="/teacher/gap-map?period=3">See gap map</Link><button className="btn" onClick={() => setJob(null)}>Scan more</button></div>}
      </div>
      <div className="mt-4 h-3 overflow-hidden rounded-lg bg-[#e3eee1]"><div className="h-full bg-brand transition-all" style={{ width: `${(job.done / job.total) * 100}%` }} /></div>

      {problems.length > 0 && (
        <Card className="mt-4 border-notyet-bg"><h3 className="font-semibold">Pages that need attention</h3>
          {problems.map((p) => <div key={p.pageId} className="border-t border-[#eef2ee] py-2 text-[13px]"><b>{p.fileName}</b>: {p.message}</div>)}
        </Card>
      )}

      {withImages.length > 0 && (
        <>
          <h2 className="h2 mt-6">Scanned pages, as Adaptis read them</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {withImages.map((r) => (
              <Card key={r.pageId} className="p-3">
                <img src={r.imagePath!} alt={`Scan for ${r.studentName}`} className="rounded border border-rule" />
                <div className="mt-2 font-semibold">{r.studentName}</div>
                {r.items.map((i) => (
                  <div key={i.number} className="grid grid-cols-[22px_1fr_auto] gap-2 border-t border-[#eef2ee] py-1.5 text-[13px]">
                    <span>{i.flagged ? "⚑" : i.correct ? <b className="text-brand-dark">✓</b> : <b className="text-notyet-ink">✕</b>}</span>
                    <span>Q{i.number}: read &ldquo;<b>{i.answerRead}</b>&rdquo; · {i.reason}</span>
                    <span className={`text-xs ${i.flagged ? "text-notyet-ink" : "muted"}`}>{pct(i.confidence)}</span>
                  </div>
                ))}
              </Card>
            ))}
          </div>
        </>
      )}

      {graded.length > 0 && (
        <Card className="mt-4">
          <h3 className="mb-2 font-semibold">Results by student</h3>
          <table className="w-full">
            <thead><tr><th className="th">Student</th><th className="th">Assignment</th><th className="th">Score</th><th className="th">Items</th></tr></thead>
            <tbody>{graded.map((r) => (
              <tr key={r.pageId}>
                <td className="td"><Link href={`/teacher/students/${r.studentId}`} className="font-semibold">{r.studentName}</Link></td>
                <td className="td text-[12.5px]">{r.assignmentTitle}</td>
                <td className="td">{r.items.filter((i) => !i.flagged && i.correct).length} / {r.items.filter((i) => !i.flagged).length}</td>
                <td className="td space-x-2">{r.items.map((i) => i.flagged ? <FlagPill key={i.number}>Q{i.number}</FlagPill> : <span key={i.number} className={i.correct ? "font-bold text-brand-dark" : "font-bold text-notyet-ink"}>{i.correct ? "✓" : "✕"}</span>)}</td>
              </tr>
            ))}</tbody>
          </table>
        </Card>
      )}
    </>
  );
}
