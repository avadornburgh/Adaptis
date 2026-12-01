/** Small presentational building blocks shared by every page. */
import Link from "next/link";
import { LEVEL_ICON, LEVEL_NAME, type Level } from "@/lib/mastery";

export function Card({ children, className = "", tone }: { children: React.ReactNode; className?: string; tone?: "hero" }) {
  return <div className={`card ${tone === "hero" ? "border-[#A9D3A2] bg-[#EEF6EC]" : ""} ${className}`}>{children}</div>;
}

export function Kpi({ label, value, sub, accent }: { label: string; value: React.ReactNode; sub?: React.ReactNode; accent?: "green" | "red" }) {
  return (
    <Card>
      <div className="text-[13px] muted">{label}</div>
      <div className={`mt-0.5 text-[28px] font-semibold ${accent === "green" ? "text-brand-dark" : accent === "red" ? "text-notyet-ink" : ""}`}>{value}</div>
      {sub && <div className="text-[12.5px] muted">{sub}</div>}
    </Card>
  );
}

const PILL: Record<Level, string> = { M: "bg-brand-pale text-brand-dark", E: "bg-emerging-bg text-emerging-ink", N: "bg-notyet-bg text-notyet-ink", none: "bg-[#eef0ee] text-[#6b746c]" };
/** Mastery is never color alone: icon + label always travel with the color. */
export function MasteryPill({ level, text }: { level: Level; text?: string }) {
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12.5px] font-semibold ${PILL[level]}`}>{LEVEL_ICON[level]} {text ?? LEVEL_NAME[level]}</span>;
}
export function FlagPill({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerging-bg px-2.5 py-0.5 text-[12.5px] font-semibold text-emerging-ink">⚑ {children}</span>;
}

export function Bar({ value, color = "#86B97E" }: { value: number; color?: string }) {
  return <div className="h-2 overflow-hidden rounded-md bg-[#e3eee1]"><div className="h-full rounded-md" style={{ width: `${Math.min(1, value) * 100}%`, background: color }} /></div>;
}

export function MasteryLegend() {
  return (
    <div className="flex flex-wrap items-center gap-4 text-[12.5px] muted">
      <span><i className="mr-1.5 inline-block h-3 w-3 rounded-sm bg-mastered align-[-2px]" />✓ Mastered ≥ 80%</span>
      <span><i className="mr-1.5 inline-block h-3 w-3 rounded-sm bg-emerging align-[-2px]" />~ Emerging 50–79%</span>
      <span><i className="mr-1.5 inline-block h-3 w-3 rounded-sm bg-notyet align-[-2px]" />✕ Not yet &lt; 50%</span>
      <span><i className="mr-1.5 inline-block h-3 w-3 rounded-sm border border-[#ccc] bg-[#eef0ee] align-[-2px]" />– No data (&lt; 2 items)</span>
      <span>⚑ waiting for teacher check</span>
    </div>
  );
}

export function Crumbs({ items }: { items: [string, string?][] }) {
  return (
    <div className="mb-1.5 text-[13px] muted">
      {items.map(([label, href], i) => (
        <span key={i}>{i > 0 && " / "}{href ? <Link href={href} className="font-semibold text-brand-dark">{label}</Link> : label}</span>
      ))}
    </div>
  );
}

export const short = (std: string) => std.replace("NY-", "");
export function fmtDate(iso: string, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) {
  return new Date(iso + "T12:00:00").toLocaleDateString("en-US", opts);
}
