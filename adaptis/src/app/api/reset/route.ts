/** POST: restore the original sample data (for running the demo again). */
import { NextResponse } from "next/server";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { sqlite } from "@/db";
import { jobs } from "@/lib/grading";

export const runtime = "nodejs";
// Children before parents so foreign keys stay valid
const TABLES = ["lesson_plans", "graded_items", "scan_pages", "assignment_items", "assignments", "students", "class_periods", "teachers", "standards", "units", "schools", "districts"];

export function POST() {
  const tmp = path.join(process.cwd(), "data", "fresh.db");
  execSync(`npx tsx src/db/seed.ts --out "${tmp}"`, { stdio: "ignore" });
  sqlite.exec(`ATTACH DATABASE '${tmp.replace(/'/g, "''")}' AS fresh`);
  try {
    sqlite.transaction(() => {
      TABLES.forEach((t) => sqlite.exec(`DELETE FROM main.${t}`));
      [...TABLES].reverse().forEach((t) => sqlite.exec(`INSERT INTO main.${t} SELECT * FROM fresh.${t}`));
    })();
  } finally {
    sqlite.exec("DETACH DATABASE fresh");
    for (const f of [tmp, tmp + "-wal", tmp + "-shm"]) fs.rmSync(f, { force: true });
  }
  fs.rmSync(path.join(process.cwd(), "data", "uploads"), { recursive: true, force: true });
  jobs.clear();
  return NextResponse.json({ ok: true });
}
