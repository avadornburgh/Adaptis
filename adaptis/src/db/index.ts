/**
 * Database connection. The SQLite file lives in /data/adaptis.db and is created
 * by `npm run seed` (run automatically by `npm run dev` the first time).
 */
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import * as schema from "./schema";

export const DB_PATH = path.join(process.cwd(), "data", "adaptis.db");

// Reuse one connection across hot reloads in development.
const g = globalThis as unknown as { __adaptisDb?: Database.Database };

function open() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const sqlite = new Database(DB_PATH);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  return sqlite;
}

export const sqlite = g.__adaptisDb ?? (g.__adaptisDb = open());
export const db = drizzle(sqlite, { schema });
export { schema };
