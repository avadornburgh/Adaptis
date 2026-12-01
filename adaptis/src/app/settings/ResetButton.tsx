"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function ResetButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button className="btn" disabled={busy} onClick={async () => { setBusy(true); await fetch("/api/reset", { method: "POST" }); setBusy(false); router.push("/teacher"); router.refresh(); }}>
      {busy ? "Resetting…" : "Reset demo data"}
    </button>
  );
}
