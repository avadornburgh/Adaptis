"use client";
/**
 * App frame: sidebar navigation, "Demo with sample data" banner, and the role
 * switcher (Teacher / Principal / Superintendent). There are no real logins:
 * the role is simply which part of the app you're looking at.
 */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Role = "teacher" | "principal" | "superintendent";
const NAV: Record<Role, [string, string][]> = {
  teacher: [["/teacher", "Home"], ["/teacher/classes", "Classes"], ["/teacher/gap-map", "Gap map"], ["/teacher/scan", "Scan work"], ["/teacher/review", "Review queue"], ["/teacher/plan", "Next-morning plan"], ["/teacher/setup", "Setup & print"], ["/settings", "Settings"]],
  principal: [["/principal", "School overview"], ["/settings", "Settings"]],
  superintendent: [["/superintendent", "District overview"], ["/settings", "Settings"]],
};
const HOME: Record<Role, string> = { teacher: "/teacher", principal: "/principal", superintendent: "/superintendent" };
const ME: Record<Role, [string, string, string]> = { teacher: ["MR", "Ms. Rivera", "Grade 6 Math"], principal: ["DW", "Dr. Whitfield", "Principal"], superintendent: ["JA", "Dr. Alvarado", "Superintendent"] };

function roleFromPath(path: string, last: Role): Role {
  if (path.startsWith("/principal")) return "principal";
  if (path.startsWith("/superintendent")) return "superintendent";
  if (path.startsWith("/settings")) return last;
  return "teacher";
}

export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <circle cx="16" cy="8" r="5" fill="#67B860" />
      <path d="M3 15l13 4 13-4v11l-13 4-13-4z" fill="#8FCB86" />
      <path d="M16 19v11" stroke="#fff" strokeWidth="1.5" />
    </svg>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [last, setLast] = useState<Role>("teacher");
  useEffect(() => { const r = localStorage.getItem("adaptis-role") as Role | null; if (r) setLast(r); }, []);
  const role = roleFromPath(path, last);
  useEffect(() => { localStorage.setItem("adaptis-role", role); }, [role]);
  const [pending, setPending] = useState(0);
  useEffect(() => { fetch("/api/review").then((r) => r.json()).then((d) => setPending(d.pending)).catch(() => {}); }, [path]);

  const isActive = (href: string) => (href === "/teacher" ? path === href : path.startsWith(href)) || (href === "/teacher/classes" && path.startsWith("/teacher/students"));
  const me = ME[role];

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 flex h-screen w-[68px] flex-none flex-col border-r border-rule bg-white px-2 py-4 lg:w-[232px] lg:px-3">
        <Link href={HOME[role]} className="mb-4 flex items-center gap-2.5 px-2.5 text-xl font-semibold text-brand-dark">
          <Logo /> <span className="hidden lg:inline">Adaptis</span>
        </Link>
        <nav className="space-y-0.5">
          {NAV[role].map(([href, label]) => (
            <Link key={href} href={href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] ${isActive(href) ? "bg-brand-pale font-semibold" : "hover:bg-[#f1f5f0]"}`}>
              <span className={`h-2 w-2 flex-none rounded-full ${isActive(href) ? "bg-brand-dark" : "bg-rule"}`} />
              <span className="hidden lg:inline">{label}</span>
              {href === "/teacher/review" && pending > 0 && <span className="ml-auto hidden rounded-full bg-emerging-bg px-2 text-xs font-semibold text-emerging-ink lg:inline">{pending}</span>}
            </Link>
          ))}
        </nav>
        <div className="flex-1" />
        <div className="mt-2 flex items-center gap-2.5 border-t border-rule p-2.5">
          <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-brand-pale text-[13px] font-semibold text-brand-dark">{me[0]}</span>
          <div className="hidden lg:block"><div className="font-semibold">{me[1]}</div><div className="text-xs muted">{me[2]}</div></div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-rule bg-white px-7 py-2.5">
          <span className="rounded-full bg-brand-pale px-3 py-1 text-xs font-medium text-brand-dark">Demo with sample data · all names are fictional</span>
          <span className="flex-1" />
          <span className="text-xs muted">View as</span>
          <div className="flex rounded-xl border border-rule bg-[#f1f4f0] p-0.5">
            {(["teacher", "principal", "superintendent"] as Role[]).map((r) => (
              <button key={r} onClick={() => router.push(HOME[r])} className={`rounded-lg px-3 py-1.5 text-[13px] capitalize ${role === r ? "bg-white font-semibold text-brand-dark shadow-sm" : "text-ink-sub"}`}>{r}</button>
            ))}
          </div>
        </header>
        <main className="w-full max-w-[1180px] px-8 pb-10 pt-6">{children}</main>
        <footer className="mt-auto border-t border-rule px-8 py-4 text-xs muted">Adaptis, Inc. · Education Law §2-d compliant · Sample data only</footer>
      </div>
    </div>
  );
}
