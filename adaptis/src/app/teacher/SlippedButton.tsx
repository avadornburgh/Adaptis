"use client";
import Link from "next/link";
import { useState } from "react";
import { Modal } from "@/components/Modal";

export function SlippedButton({ std, rows }: { std: string; rows: { id: string; name: string; period: number }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn btn-sm" onClick={() => setOpen(true)}>See who</button>
      {open && (
        <Modal onClose={() => setOpen(false)} title={`${rows.length} students slipped on ${std}`}>
          <table className="w-full">
            <thead><tr><th className="th">Student</th><th className="th">Period</th><th className="th"></th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.id}><td className="td font-semibold">{r.name}</td><td className="td">{r.period}</td><td className="td text-right"><Link className="text-brand-dark" href={`/teacher/students/${r.id}`}>Profile →</Link></td></tr>
            ))}</tbody>
          </table>
        </Modal>
      )}
    </>
  );
}
