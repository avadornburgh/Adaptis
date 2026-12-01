"use client";
/** "Hours given back to teachers": counts up on load, then refreshes every 15 s as new grading lands. */
import { useEffect, useRef, useState } from "react";

export function LiveCounter({ initial, scope }: { initial: number; scope: "school" | "district" }) {
  const [target, setTarget] = useState(initial);
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const start = performance.now(), a = from.current;
    let raf = 0;
    const step = (t: number) => { const k = Math.min(1, (t - start) / 1300); const v = a + (target - a) * (1 - Math.pow(1 - k, 3)); setShown(v); from.current = v; if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  useEffect(() => {
    const id = setInterval(() => fetch(`/api/hours?scope=${scope}`).then((r) => r.json()).then((d) => setTarget(d.hours)).catch(() => {}), 15000);
    return () => clearInterval(id);
  }, [scope]);
  return (
    <div className="card px-4 py-3">
      <div className="text-xs muted"><span className="mr-1.5 inline-block h-2 w-2 animate-pulse rounded-full bg-brand" />Hours given back to teachers</div>
      <div className="text-[30px] font-bold tabular-nums text-brand-dark">{shown.toFixed(1)} hrs</div>
    </div>
  );
}
