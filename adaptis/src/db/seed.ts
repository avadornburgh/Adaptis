/**
 * Seed script: builds data/adaptis.db with fictional sample data.
 *   npm run seed           create the database if it doesn't exist
 *   npm run reset          wipe and rebuild it (also resets the live demo)
 *
 * Student answers are simulated with a fixed random seed, so every machine
 * gets the same names, scores and story.
 */
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import {
  DISTRICT, SCHOOLS, TEACHERS, UNITS, STANDARDS, ASSIGNMENTS, EXIT_TICKET,
  FIRST_NAMES, LAST_NAMES, DEMO_TEACHER, CURRENT_UNIT,
} from "../lib/sample-data";

const outArg = process.argv.indexOf("--out");
const DB_PATH = outArg > -1 ? path.resolve(process.argv[outArg + 1]) : path.join(process.cwd(), "data", "adaptis.db");
const force = process.argv.includes("--force") || outArg > -1;

if (fs.existsSync(DB_PATH) && !force) {
  console.log("Database already exists. Use `npm run reset` to rebuild it.");
  process.exit(0);
}
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
for (const f of [DB_PATH, DB_PATH + "-wal", DB_PATH + "-shm"]) if (fs.existsSync(f)) fs.rmSync(f);
if (outArg === -1) fs.rmSync(path.join(process.cwd(), "data", "uploads"), { recursive: true, force: true });

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");

// ---- Tables (kept in sync with src/db/schema.ts) ----
db.exec(`
CREATE TABLE districts (id TEXT PRIMARY KEY, name TEXT NOT NULL, state TEXT NOT NULL);
CREATE TABLE schools (id TEXT PRIMARY KEY, district_id TEXT NOT NULL REFERENCES districts(id), name TEXT NOT NULL);
CREATE TABLE teachers (id TEXT PRIMARY KEY, school_id TEXT NOT NULL REFERENCES schools(id), name TEXT NOT NULL, course TEXT NOT NULL DEFAULT 'Grade 6 Mathematics');
CREATE TABLE class_periods (id TEXT PRIMARY KEY, teacher_id TEXT NOT NULL REFERENCES teachers(id), period INTEGER NOT NULL);
CREATE TABLE students (id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES class_periods(id), first_name TEXT NOT NULL, last_name TEXT NOT NULL);
CREATE TABLE units (number INTEGER PRIMARY KEY, name TEXT NOT NULL, weeks TEXT NOT NULL, dates TEXT NOT NULL);
CREATE TABLE standards (id TEXT PRIMARY KEY, unit INTEGER NOT NULL REFERENCES units(number), name TEXT NOT NULL, description TEXT NOT NULL);
CREATE TABLE assignments (id TEXT PRIMARY KEY, teacher_id TEXT NOT NULL REFERENCES teachers(id), code TEXT NOT NULL, title TEXT NOT NULL, date TEXT NOT NULL, week TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'draft');
CREATE TABLE assignment_items (id TEXT PRIMARY KEY, assignment_id TEXT NOT NULL REFERENCES assignments(id), number INTEGER NOT NULL, prompt TEXT NOT NULL, answer_key TEXT NOT NULL, standard_id TEXT NOT NULL REFERENCES standards(id), points REAL NOT NULL DEFAULT 1, common_errors TEXT NOT NULL DEFAULT '[]');
CREATE TABLE scan_pages (id TEXT PRIMARY KEY, job_id TEXT NOT NULL, assignment_id TEXT, student_id TEXT, page INTEGER NOT NULL DEFAULT 1, image_path TEXT, status TEXT NOT NULL DEFAULT 'queued', source TEXT NOT NULL DEFAULT 'sample', created_at TEXT NOT NULL);
CREATE TABLE graded_items (id TEXT PRIMARY KEY, student_id TEXT NOT NULL REFERENCES students(id), assignment_id TEXT NOT NULL REFERENCES assignments(id), item_id TEXT NOT NULL REFERENCES assignment_items(id), standard_id TEXT NOT NULL REFERENCES standards(id), scan_page_id TEXT, answer_read TEXT NOT NULL, ai_correct INTEGER NOT NULL, correct INTEGER NOT NULL, partial_credit REAL, confidence REAL NOT NULL, reason TEXT NOT NULL, flagged INTEGER NOT NULL, confirmed INTEGER NOT NULL, changed INTEGER NOT NULL DEFAULT 0, graded_at TEXT NOT NULL, reviewed_at TEXT);
CREATE INDEX gi_student ON graded_items(student_id);
CREATE INDEX gi_assignment ON graded_items(assignment_id);
CREATE TABLE lesson_plans (id TEXT PRIMARY KEY, class_id TEXT NOT NULL REFERENCES class_periods(id), date TEXT NOT NULL, standard_id TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Draft', source TEXT NOT NULL DEFAULT 'template', content TEXT NOT NULL, approved_at TEXT, updated_at TEXT NOT NULL);
`);

// ---- Seeded random numbers ----
function mulberry32(a: number) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const rng = mulberry32(20261015);
const pick = <T,>(a: readonly T[]) => a[Math.floor(rng() * a.length)];
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

const ins = {
  district: db.prepare("INSERT INTO districts VALUES (?,?,?)"),
  school: db.prepare("INSERT INTO schools VALUES (?,?,?)"),
  teacher: db.prepare("INSERT INTO teachers (id, school_id, name) VALUES (?,?,?)"),
  cls: db.prepare("INSERT INTO class_periods VALUES (?,?,?)"),
  student: db.prepare("INSERT INTO students VALUES (?,?,?,?)"),
  unit: db.prepare("INSERT INTO units VALUES (?,?,?,?)"),
  std: db.prepare("INSERT INTO standards VALUES (?,?,?,?)"),
  asg: db.prepare("INSERT INTO assignments VALUES (?,?,?,?,?,?,?)"),
  item: db.prepare("INSERT INTO assignment_items VALUES (?,?,?,?,?,?,?,?)"),
  graded: db.prepare(`INSERT INTO graded_items (id, student_id, assignment_id, item_id, standard_id, answer_read, ai_correct, correct, confidence, reason, flagged, confirmed, changed, graded_at, reviewed_at)
                      VALUES (@id,@studentId,@assignmentId,@itemId,@standardId,@answerRead,@aiCorrect,@correct,@confidence,@reason,@flagged,@confirmed,@changed,@gradedAt,@reviewedAt)`),
};

const currentStds = STANDARDS.filter((s) => s.unit === CURRENT_UNIT).map((s) => s.id);
// How hard each standard is for this simulated cohort
const difficulty: Record<string, number> = { "NY-6.RP.1": 0.08, "NY-6.RP.2": 0.02, "NY-6.RP.3a": -0.05, "NY-6.RP.3b": -0.01, "NY-6.RP.3c": -0.09 };

type SimStudent = { id: string; first: string; last: string; base: number; skill: Record<string, number>; classId: string };

db.transaction(() => {
  ins.district.run(DISTRICT.id, DISTRICT.name, DISTRICT.state);
  SCHOOLS.forEach((s) => ins.school.run(s.id, DISTRICT.id, s.name));
  UNITS.forEach((u) => ins.unit.run(u.number, u.name, u.weeks, u.dates));
  STANDARDS.forEach((s) => ins.std.run(s.id, s.unit, s.name, s.description));

  const usedNames = new Set<string>();
  let gid = 0;

  for (const T of TEACHERS) {
    ins.teacher.run(T.id, T.schoolId, T.name);

    // Assignments A1–A6 (graded) and tonight's exit ticket A7 (printed, not graded)
    for (const A of [...ASSIGNMENTS, EXIT_TICKET]) {
      const aid = `${T.id}-${A.code}`;
      ins.asg.run(aid, T.id, A.code, A.title, A.date, A.week, A.code === "A7" ? "printed" : "graded");
      A.items.forEach((it, i) => ins.item.run(`${aid}-${i + 1}`, aid, i + 1, it.q, it.key, it.std, 1, JSON.stringify(it.wrong)));
    }

    // Students
    const roster: SimStudent[] = [];
    for (const P of T.periods) {
      const classId = `${T.id}-${P.p}`;
      ins.cls.run(classId, T.id, P.p);
      const list: SimStudent[] = [];
      for (let i = 0; i < P.n; i++) {
        let f: string, l: string;
        do { f = pick(FIRST_NAMES); l = pick(LAST_NAMES); } while (usedNames.has(f + l));
        usedNames.add(f + l);
        const base = clamp(0.775 + P.off + (rng() + rng() + rng() - 1.5) * 0.2, 0.4, 0.97);
        const skill: Record<string, number> = {};
        currentStds.forEach((s) => (skill[s] = difficulty[s] + (rng() - 0.5) * 0.16));
        list.push({ id: `${T.prefix}${P.p}${String(i + 1).padStart(2, "0")}`, first: f, last: l, base, skill, classId });
      }
      // The three students whose sample scans ship in /public/samples
      if (T.id === DEMO_TEACHER && P.p === 3) {
        Object.assign(list[0], { first: "Jordan", last: "Bailey", base: 0.74 });
        Object.assign(list[1], { first: "Amaya", last: "Torres", base: 0.9 });
        Object.assign(list[2], { first: "Liam", last: "Chen", base: 0.55 });
      }
      list.forEach((s) => ins.student.run(s.id, s.classId, s.first, s.last));
      roster.push(...list);
    }

    // Graded work for A1–A6
    ASSIGNMENTS.forEach((A, ai) => {
      const t = ai / (ASSIGNMENTS.length - 1); // students improve a little over the unit
      for (const st of roster) {
        A.items.forEach((it, qi) => {
          const p = clamp(st.base + st.skill[it.std] + 0.09 * t - 0.03, 0.05, 0.98);
          const correct = rng() < p;
          let confidence = 0.955 + rng() * 0.044;
          let flagged = false;
          if (rng() < 0.025) { confidence = 0.7 + rng() * 0.24; flagged = true; }
          const w = pick(it.wrong);
          // Teachers changed a small share of AI grades in earlier weeks
          const changed = rng() < (flagged ? 0.25 : 0.022);
          ins.graded.run({
            id: `g${gid++}`, studentId: st.id, assignmentId: `${T.id}-${A.code}`, itemId: `${T.id}-${A.code}-${qi + 1}`,
            standardId: it.std, answerRead: correct ? it.key : w[0], aiCorrect: changed ? (correct ? 0 : 1) : correct ? 1 : 0,
            correct: correct ? 1 : 0, confidence, reason: correct ? "Matches the answer key" : w[1],
            flagged: flagged ? 1 : 0, confirmed: 1, changed: changed ? 1 : 0,
            gradedAt: `${A.date}T22:00:00`, reviewedAt: `${A.date}T07:30:00`,
          });
        });
      }
    });
  }

  // ---- Demo story tweaks for Ms. Rivera ----
  // 1) Four low-confidence items from yesterday's quiz are still waiting for review.
  const p3 = db.prepare("SELECT id FROM students WHERE class_id = 'rivera-3' ORDER BY last_name").all() as { id: string }[];
  const pending: [number, number, string, string, number][] = [
    [4, 10, "72", "Second digit could be a 2 or a 7", 0.71],
    [9, 5, "15", "Answer written outside the answer box", 0.83],
    [14, 9, "9", "Erased answer partly visible under the new one", 0.88],
    [20, 8, "60 miles", 'Units unclear: could read "60 mi" or "6 mi"', 0.79],
  ];
  const samples = new Set(["R301", "R302", "R303"]);
  const others = p3.filter((s) => !samples.has(s.id));
  for (const [idx, num, read, why, conf] of pending) {
    const key = ASSIGNMENTS[5].items[num - 1].key;
    const ok = read === key ? 1 : 0;
    db.prepare(`UPDATE graded_items SET flagged=1, confirmed=0, changed=0, reviewed_at=NULL, confidence=?, answer_read=?, reason=?, ai_correct=?, correct=?
                WHERE student_id=? AND item_id=?`).run(conf, read, why, ok, ok, others[idx].id, `rivera-A6-${num}`);
  }
  // 2) Jordan Bailey has 7 of 8 right on NY-6.RP.3c, so approving his flagged exit-ticket
  //    answer visibly moves the gap map from Emerging to Mastered.
  const jb = db.prepare("SELECT id, item_id FROM graded_items WHERE student_id='R301' AND standard_id='NY-6.RP.3c' ORDER BY assignment_id, item_id").all() as { id: string; item_id: string }[];
  jb.forEach((g, i) => {
    const ok = i !== 2;
    db.prepare("UPDATE graded_items SET correct=?, ai_correct=?, flagged=0, confirmed=1, changed=0, confidence=0.98, answer_read=(SELECT CASE WHEN ? THEN answer_key ELSE json_extract(common_errors,'$[0][0]') END FROM assignment_items WHERE id=?), reason=? WHERE id=?")
      .run(ok ? 1 : 0, ok ? 1 : 0, ok ? 1 : 0, g.item_id, ok ? "Matches the answer key" : "Multiplied the part by the percent instead of finding the whole", g.id);
  });
})();

const count = (t: string) => (db.prepare(`SELECT COUNT(*) n FROM ${t}`).get() as { n: number }).n;
console.log(`Seeded ${DB_PATH}: ${count("students")} students, ${count("assignments")} assignments, ${count("graded_items")} graded items.`);
db.close();
