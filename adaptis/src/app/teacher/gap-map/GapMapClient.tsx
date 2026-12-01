"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Modal } from "@/components/Modal";
import { FlagPill, MasteryLegend, MasteryPill, short } from "@/components/ui";
import { LEVEL_ICON, LEVEL_NAME, pct, type Mastery } from "@/lib/mastery";

type Row = { id: string; name: string; period: number; cells: Mastery[] };
type CellItem = { assignment: string; date: string; prompt: string; answerRead: string; answerKey: string; correct: boolean; counts: boolean; changed: boolean; confidence: number };

const CELL = { M: "bg-mastered text-white", E: "bg-emerging text-[#3d2a05]", N: "bg-notyet text-white", none: "bg-[#eef0ee] text-[#7a837b]" };

export function GapMapClient({ periods, period, highlight, changed, standards, rows }: {
  periods: number[]; period: number | "all"; highlight: string | null; changed: string | null;
  standards: { id: string; name: string; mastered: number }[]; rows: Row[];
}) {
  const router = useRouter();
  const [detail, setDetail] = useState<{ row: Row; std: string; m: Mastery; items: CellItem[] | null } | null>(null);

  async function open(row: Row, std: string, m: Mastery) {
    setDetail({ row, std, m, items: null });
    const r = await fetch(`/api/gap-cell?student=${row.id}&std=${encodeURIComponent(std)}`);
    setDetail({ row, std, m, items: (await r.json()).items });
  }
  const setParam = (k: string, v: string | null) => {
    const p = new URLSearchParams(window.location.search);
    if (v == null) p.delete(k); else p.set(k, v);
    router.push(`/teacher/gap-map?${p.toString()}`);
  };

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><h1 className="h1">Gap map</h1><p className="muted">Students × standards in Unit 1: Ratios &amp; Rates. Click any cell to see the graded work behind it.</p></div>
        <label className="flex items-center gap-2 text-[13px] muted">Class period
          <select className="btn font-medium" value={String(period)} onChange={(e) => setParam("period", e.target.value)}>
            <option value="all">All periods</option>
            {periods.map((p) => <option key={p} value={p}>Period {p}</option>)}
          </select>
        </label>
      </div>
      <div className="mb-2.5 mt-3.5 flex flex-wrap items-center justify-between gap-2">
        <MasteryLegend />
        {highlight && <button className="btn btn-sm" onClick={() => setParam("std", null)}>Clear highlight: {short(highlight)}</button>}
      </div>
      <div className="max-h-[66vh] overflow-auto rounded-xl border border-rule bg-white">
        <table className="w-full border-collapse">
          <thead><tr>
            <th className="sticky top-0 z-10 bg-white px-2 py-2 text-left text-[12.5px] font-semibold muted">Student ({rows.length})</th>
            {standards.map((s) => (
              <th key={s.id} className={`sticky top-0 z-10 px-2 py-2 text-center text-[12.5px] ${highlight === s.id ? "bg-brand-pale" : "bg-white"}`}>
                <div className="font-semibold">{short(s.id)}</div><div className="font-normal muted">{s.name}</div>
                <div className="font-semibold text-brand-dark">{s.mastered} of {rows.length} mastered</div>
              </th>
            ))}
          </tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.id} className="border-t border-[#eef2ee]">
              <td className="sticky left-0 whitespace-nowrap bg-white px-2 py-1"><Link href={`/teacher/students/${r.id}`} className="font-semibold text-brand-dark">{r.name}</Link> <span className="text-xs muted">P{r.period}</span></td>
              {r.cells.map((m, i) => {
                const std = standards[i].id;
                const pulse = changed === `${r.id}|${std}`;
                return (
                  <td key={std} className="px-1.5 py-1" style={{ opacity: highlight && highlight !== std ? 0.35 : 1 }}>
                    <button onClick={() => open(r, std, m)} aria-label={`${r.name} ${std} ${LEVEL_NAME[m.level]}`}
                      className={`flex h-[30px] w-full min-w-[96px] items-center justify-center gap-1 rounded-lg text-xs font-semibold hover:outline hover:outline-2 hover:outline-offset-1 hover:outline-ink ${CELL[m.level]} ${pulse ? "outline outline-[3px] outline-offset-2 outline-brand" : ""}`}>
                      {LEVEL_ICON[m.level]} {m.level === "none" ? "No data" : pct(m.pct)}{m.pending ? " ⚑" : ""}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}</tbody>
        </table>
      </div>

      {detail && (
        <Modal onClose={() => setDetail(null)} wide>
          <div className="text-[12.5px] muted">{detail.std}</div>
          <h2 className="h2">{detail.row.name} · Period {detail.row.period}</h2>
          <div className="mb-3 flex items-center gap-3"><MasteryPill level={detail.m.level} /><span className="muted">{detail.m.correct} of {detail.m.n} counted items correct{detail.m.pending ? ` · ${detail.m.pending} waiting for teacher check (not counted)` : ""}</span></div>
          {!detail.items ? <p className="muted">Loading…</p> : (
            <table className="w-full">
              <thead><tr>{["Assignment", "Question", "Answer as read", "Key", "Result", "Confidence"].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
              <tbody>{detail.items.map((x, i) => (
                <tr key={i}>
                  <td className="td text-[12.5px]">{x.assignment}<div className="muted">{x.date}</div></td>
                  <td className="td text-[12.5px]">{x.prompt}</td>
                  <td className="td">{x.answerRead}</td><td className="td">{x.answerKey}</td>
                  <td className="td">{!x.counts ? <FlagPill>Needs teacher check</FlagPill> : x.correct ? <b className="text-brand-dark">✓ Correct</b> : <b className="text-notyet-ink">✕ Incorrect</b>}{x.changed && <div className="text-xs muted">teacher changed</div>}</td>
                  <td className="td">{pct(x.confidence)}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
          <div className="mt-4 flex gap-2">
            <Link className="btn" href={`/teacher/students/${detail.row.id}`}>Open student profile</Link>
            {detail.m.pending > 0 && <Link className="btn-primary" href="/teacher/review">Review flagged items</Link>}
          </div>
        </Modal>
      )}
    </>
  );
}
