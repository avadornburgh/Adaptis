"use client";
import { useEffect } from "react";

export function Modal({ title, onClose, children, wide }: { title?: React.ReactNode; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[rgba(30,40,31,.38)] p-5" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`max-h-[88vh] w-full overflow-auto rounded-2xl bg-white p-6 shadow-2xl ${wide ? "max-w-4xl" : "max-w-3xl"}`}>
        <button onClick={onClose} className="float-right text-2xl leading-none muted" aria-label="Close">×</button>
        {title && <h2 className="h2">{title}</h2>}
        {children}
      </div>
    </div>
  );
}

/** Lightweight toast used after actions (review, approve…). */
export function Toast({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return <div className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-brand-dark px-4 py-2.5 font-medium text-white shadow-lg">{msg}</div>;
}
