/** Runs before `next dev` / `next start`: seeds the database on first run. */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import Database from "better-sqlite3";

const dbPath = path.join(process.cwd(), "data", "adaptis.db");
// `next build` opens the database while collecting page data, which leaves an empty file behind,
// so check for the tables rather than just the file.
function isSeeded() {
  if (!fs.existsSync(dbPath)) return false;
  const db = new Database(dbPath, { readonly: true });
  try {
    return Boolean(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='teachers'").get());
  } finally {
    db.close();
  }
}

if (!isSeeded()) {
  console.log("No database yet. Seeding sample data…");
  execSync("npx tsx src/db/seed.ts --force", { stdio: "inherit" }); // only reached when there are no tables
}

const envFile = path.join(process.cwd(), ".env");
const envText = fs.existsSync(envFile) ? fs.readFileSync(envFile, "utf8") : "";
if (!process.env.ANTHROPIC_API_KEY && !/^ANTHROPIC_API_KEY=\S+/m.test(envText)) {
  console.log("No ANTHROPIC_API_KEY set: grading and lesson drafts will use stored sample results.");
}
