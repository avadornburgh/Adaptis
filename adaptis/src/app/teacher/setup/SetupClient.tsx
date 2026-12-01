"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Card, fmtDate, short } from "@/components/ui";
import { Modal, Toast } from "@/components/Modal";

type Item = { id?: string; number: number; prompt: string; answerKey: string; standardId: string };
type Asg = { id: string; title: string; date: string; status: string; items: Item[] };
type Props = {
  tab: "wizard" | "builder" | "print"; district: { name: string; state: string }; schools: { id: string; name: string }[];
  units: { number: number; name: string; weeks: string; dates: string }[]; standards: { id: string; unit: number; name: string; description: string }[];
  currentUnit: number; classes: { period: number; students: { id: string; name: string }[] }[]; assignments: Asg[];
};
const STEPS = ["District", "School", "Course", "Pacing guide", "Standards", "Answer keys"];

export function SetupClient(p: Props) {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 3500); };
  const tabs: [Props["tab"], string][] = [["wizard", "Setup"], ["builder", "Assignment builder"], ["print", "Print class set"]];
  return (
    <>
      <h1 className="h1">Setup &amp; print</h1>
      <p className="muted">Connect your pacing guide, build assignments with answer keys, and print a class set with a QR code on every page.</p>
      <div className="mb-5 mt-4 flex gap-2 border-b border-rule">
        {tabs.map(([k, l]) => <button key={k} onClick={() => router.push(`/teacher/setup?tab=${k}`)} className={`rounded-t-xl border border-b-0 border-rule bg-white px-4 py-2 ${p.tab === k ? "font-semibold shadow-[inset_0_-2px_0_#24632C]" : "muted"}`}>{l}</button>)}
      </div>
      {p.tab === "wizard" && <Wizard {...p} flash={flash} />}
      {p.tab === "builder" && <Builder {...p} flash={flash} />}
      {p.tab === "print" && <Print {...p} />}
      <Toast msg={toast} />
    </>
  );
}

function Wizard({ district, schools, units, standards, classes, assignments, flash }: Props & { flash: (m: string) => void }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const saveKey = async (id: string, answerKey: string) => {
    await fetch("/api/answer-key", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, answerKey }) });
    flash("Answer key updated");
  };
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {STEPS.map((s, i) => <button key={s} onClick={() => setStep(i)} className={`rounded-full px-3 py-1.5 text-[13px] ${i === step ? "bg-brand-dark text-white" : i < step ? "bg-brand-pale text-brand-dark" : "bg-[#f0f3ef] muted"}`}><b>{i < step ? "✓" : i + 1}</b> {s}</button>)}
      </div>
      <Card>
        <h2 className="h2">{step + 1}. {STEPS[step]}</h2>
        {step === 0 && <><label className="mb-1 block text-[13px] font-semibold">District</label><select className="input max-w-md"><option>{district.name} ({district.state})</option></select><p className="mt-2 text-[12.5px] muted">Your district&apos;s data privacy agreement under NY Education Law §2-d is on file.</p></>}
        {step === 1 && <><label className="mb-1 block text-[13px] font-semibold">School</label><select className="input max-w-md">{schools.map((s) => <option key={s.id}>{s.name}</option>)}</select></>}
        {step === 2 && <><label className="mb-1 block text-[13px] font-semibold">Course</label><select className="input max-w-md"><option>Grade 6 Mathematics</option></select>
          <div className="mt-3 flex flex-wrap gap-2">{classes.map((c) => <span key={c.period} className="rounded-full bg-[#f0f4ef] px-2.5 py-1 text-[12.5px]">✓ Period {c.period} · {c.students.length} students</span>)}</div></>}
        {step === 3 && <>
          <div className="mb-3 flex items-center gap-3"><span className="rounded-full bg-brand-pale px-2.5 py-0.5 text-[12.5px] font-semibold text-brand-dark">✓ Sample pacing guide loaded</span>
            <label className="btn btn-sm cursor-pointer">Upload your own<input type="file" className="hidden" onChange={() => flash("Pacing guide import is out of scope for the demo; the sample guide stays loaded.")} /></label></div>
          <table className="w-full"><thead><tr>{["Unit", "Weeks", "Dates", "Standards"].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody>{units.map((u) => <tr key={u.number}><td className="td"><b>Unit {u.number}: {u.name}</b></td><td className="td">{u.weeks}</td><td className="td">{u.dates}</td><td className="td">{standards.filter((s) => s.unit === u.number).map((s) => <span key={s.id} className="mr-1 rounded-full bg-[#f0f4ef] px-2 py-0.5 text-[12.5px]">{short(s.id)}</span>)}</td></tr>)}</tbody></table>
        </>}
        {step === 4 && <table className="w-full"><thead><tr>{["Standard", "Description", "Assignments"].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
          <tbody>{standards.map((s) => { const n = assignments.filter((a) => a.items.some((i) => i.standardId === s.id)).length; return <tr key={s.id}><td className="td"><b>{s.id}</b><div className="text-[12.5px] muted">{s.name}</div></td><td className="td text-[12.5px]">{s.description}</td><td className="td">{n || <span className="text-[12.5px] muted">later unit</span>}</td></tr>; })}</tbody></table>}
        {step === 5 && assignments.map((a) => (
          <details key={a.id} className="border-t border-[#eef2ee] py-2 first:border-0">
            <summary className="cursor-pointer"><b>{a.title}</b> <span className="text-[12.5px] muted">· {fmtDate(a.date)} · {a.items.length} items · {a.status}</span></summary>
            <table className="mt-1.5 w-full"><tbody>{a.items.map((i) => (
              <tr key={i.id}><td className="td w-8 text-[12.5px]">{i.number}.</td><td className="td text-[12.5px]">{i.prompt}</td>
                <td className="td w-44"><input defaultValue={i.answerKey} className="input py-1" onBlur={(e) => e.target.value !== i.answerKey && saveKey(i.id!, e.target.value)} /></td>
                <td className="td"><span className="rounded-full bg-[#f0f4ef] px-2 py-0.5 text-[12.5px]">{short(i.standardId)}</span></td></tr>
            ))}</tbody></table>
          </details>
        ))}
        <div className="mt-5 flex gap-2">
          {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>Back</button>}
          {step < 5 ? <button className="btn-primary" onClick={() => setStep(step + 1)}>Next</button> : <button className="btn-primary" onClick={() => { flash("Setup complete"); router.push("/teacher/setup?tab=builder"); }}>Finish setup</button>}
        </div>
      </Card>
    </>
  );
}

function Builder({ standards, currentUnit, classes, flash }: Props & { flash: (m: string) => void }) {
  const router = useRouter();
  const cur = standards.filter((s) => s.unit === currentUnit).map((s) => s.id);
  const [title, setTitle] = useState("Exit Ticket 8: Unit Rates Review");
  const [stds, setStds] = useState<string[]>(["NY-6.RP.2", "NY-6.RP.3b"]);
  const [items, setItems] = useState<Item[]>([
    { number: 1, prompt: "6 tickets cost $42. What is the price per ticket?", answerKey: "$7", standardId: "NY-6.RP.2" },
    { number: 2, prompt: "A plane flies 1,200 miles in 3 hours. How far in 5 hours?", answerKey: "2,000 miles", standardId: "NY-6.RP.3b" },
  ]);
  const upd = (i: number, patch: Partial<Item>) => setItems(items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const sample = classes[0]?.students[0] ?? { id: "R101", name: "Student" };

  async function save() {
    const r = await fetch("/api/assignments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, items }) });
    const d = await r.json();
    if (!r.ok) return flash(d.error);
    flash("Assignment saved. Ready to print.");
    router.push(`/teacher/setup?tab=print&assignment=${d.id}`);
    router.refresh();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <label className="mb-1 block text-[13px] font-semibold">Assignment title</label>
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        <label className="mb-1 mt-3 block text-[13px] font-semibold">Standards covered</label>
        <div className="flex flex-wrap gap-1.5">{cur.map((s) => (
          <label key={s} className="cursor-pointer rounded-full bg-[#f0f4ef] px-2.5 py-1 text-[12.5px]"><input type="checkbox" className="mr-1" checked={stds.includes(s)} onChange={(e) => setStds(e.target.checked ? [...stds, s] : stds.filter((x) => x !== s))} />{short(s)}</label>
        ))}</div>
        <div className="mt-4 text-[13px] font-semibold">Questions and answer keys</div>
        {items.map((it, i) => (
          <div key={i} className="my-2 rounded-xl border border-rule p-2.5">
            <div className="flex justify-between text-[12.5px]"><b>Question {i + 1}</b><button className="btn btn-sm" onClick={() => setItems(items.filter((_, j) => j !== i).map((x, j) => ({ ...x, number: j + 1 })))}>Remove</button></div>
            <textarea className="input mt-1.5" rows={2} value={it.prompt} onChange={(e) => upd(i, { prompt: e.target.value })} />
            <div className="mt-1.5 flex gap-2">
              <input className="input" placeholder="Answer key" value={it.answerKey} onChange={(e) => upd(i, { answerKey: e.target.value })} />
              <select className="input w-44" value={it.standardId} onChange={(e) => upd(i, { standardId: e.target.value })}>{(stds.length ? stds : cur).map((s) => <option key={s}>{s}</option>)}</select>
            </div>
          </div>
        ))}
        <div className="flex gap-2">
          <button className="btn" onClick={() => setItems([...items, { number: items.length + 1, prompt: "", answerKey: "", standardId: stds[0] ?? cur[0] }])}>+ Add question</button>
          <button className="btn-primary" onClick={save} disabled={!title || !items.length || items.some((i) => !i.prompt || !i.answerKey)}>Save assignment</button>
        </div>
      </Card>
      <div><div className="mb-2 text-[12.5px] muted">Worksheet preview (one student&apos;s page)</div><Sheet title={title} items={items} student={sample} period={classes[0]?.period ?? 1} assignmentId="preview" /></div>
    </div>
  );
}

/** HTML preview of a printed page, matching the PDF layout. */
function Sheet({ title, items, student, period, assignmentId, onClick }: { title: string; items: Item[]; student: { id: string; name: string }; period: number; assignmentId: string; onClick?: () => void }) {
  const [qr, setQr] = useState("");
  const payload = { d: "LCSD", s: "LMS", t: "rivera", p: period, sid: student.id, a: assignmentId, pg: 1 };
  useEffect(() => { QRCode.toString(JSON.stringify(payload), { type: "svg", margin: 0 }).then(setQr); }, [student.id, assignmentId, period]); // eslint-disable-line react-hooks/exhaustive-deps
  const stds = [...new Set(items.map((i) => i.standardId))].join(", ");
  return (
    <div onClick={onClick} className={`relative aspect-[8.5/11] overflow-hidden border border-rule bg-white p-[7%] text-[11px] text-[#111] shadow ${onClick ? "cursor-pointer hover:border-brand-muted" : ""}`}>
      <div className="absolute right-[6%] top-[5%] w-[16%]" dangerouslySetInnerHTML={{ __html: qr }} />
      <div className="max-w-[74%] text-[13px] font-bold">{title || "Untitled assignment"}</div>
      <div className="mb-2 text-[9.5px] text-[#444]">Standards: {stds || "–"}</div>
      <div className="mb-2">Name: <b>{student.name}</b> · Period {period}</div>
      {items.slice(0, 5).map((i) => <div key={i.number} className="flex justify-between gap-2 border-b border-[#ddd] py-2"><span>{i.number}. {i.prompt}</span><span className="h-7 w-[30%] flex-none border border-[#bbb]" /></div>)}
      <div className="absolute bottom-[3%] left-[7%] text-[8px] text-[#777]">Adaptis · Lakeview Middle School · Ms. Rivera</div>
    </div>
  );
}

function Print({ assignments, classes }: Props) {
  const params = useSearchParams();
  const printable = [...assignments].reverse();
  const [aid, setAid] = useState(params?.get("assignment") ?? printable.find((a) => a.id.endsWith("A7"))?.id ?? printable[0].id);
  const [period, setPeriod] = useState(3);
  const [qrInfo, setQrInfo] = useState<{ name: string; payload: object } | null>(null);
  const a = assignments.find((x) => x.id === aid) ?? printable[0];
  const roster = classes.find((c) => c.period === period)?.students ?? [];
  return (
    <>
      <Card>
        <div className="flex flex-wrap items-end gap-4">
          <div><label className="mb-1 block text-[13px] font-semibold">Assignment</label><select className="input" value={a.id} onChange={(e) => setAid(e.target.value)}>{printable.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></div>
          <div><label className="mb-1 block text-[13px] font-semibold">Class period</label><select className="input" value={period} onChange={(e) => setPeriod(+e.target.value)}>{classes.map((c) => <option key={c.period} value={c.period}>Period {c.period} ({c.students.length} students)</option>)}</select></div>
          <div className="ml-auto text-right">
            <a className="btn-primary" href={`/api/print?assignment=${a.id}&period=${period}`}>Print class set · {roster.length} pages (PDF)</a>
            <div className="mt-1 text-[12.5px] muted">One page per student, each with its own QR code</div>
          </div>
        </div>
      </Card>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {roster.slice(0, 8).map((s) => (
          <div key={s.id}>
            <Sheet title={a.title} items={a.items} student={s} period={period} assignmentId={a.id} onClick={() => setQrInfo({ name: s.name, payload: { d: "LCSD", s: "LMS", t: "rivera", p: period, sid: s.id, a: a.id, pg: 1 } })} />
            <div className="mt-1 text-center text-[12.5px] muted">{s.name} · click to decode QR</div>
          </div>
        ))}
      </div>
      <p className="mt-2 text-[12.5px] muted">+ {Math.max(0, roster.length - 8)} more pages in the class set</p>
      {qrInfo && (
        <Modal title={`QR code on ${qrInfo.name}'s page`} onClose={() => setQrInfo(null)}>
          <p className="muted">When the scanned page comes back, Adaptis reads this code to route it to the right student and assignment.</p>
          <pre className="mt-2 rounded-lg bg-[#f4f7f3] p-3 text-[12.5px]">{JSON.stringify(qrInfo.payload, null, 2)}</pre>
        </Modal>
      )}
    </>
  );
}
