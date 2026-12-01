/**
 * Read models for the dashboards. Each "bundle" loads one teacher's data once,
 * then the helper functions compute everything in memory (a few thousand rows).
 */
import { db, schema } from "@/db";
import { eq, inArray } from "drizzle-orm";
import { CURRENT_UNIT, DEMO_TEACHER } from "./sample-data";
import { agreement, counts, hoursSaved, levelOf, mastery, type Mastery } from "./mastery";
import type { GradedItem, Student } from "@/db/schema";

export type StudentRow = Student & { name: string; period: number };

export function getStandards() {
  return db.select().from(schema.standards).all();
}
export function getUnits() {
  return db.select().from(schema.units).all();
}
export function currentStandards() {
  return getStandards().filter((s) => s.unit === CURRENT_UNIT);
}

export function getTeacherBundle(teacherId = DEMO_TEACHER) {
  const teacher = db.select().from(schema.teachers).where(eq(schema.teachers.id, teacherId)).get()!;
  const classes = db.select().from(schema.classPeriods).where(eq(schema.classPeriods.teacherId, teacherId)).all().sort((a, b) => a.period - b.period);
  const classIds = classes.map((c) => c.id);
  const periodOf = new Map(classes.map((c) => [c.id, c.period]));
  const students: StudentRow[] = db.select().from(schema.students).where(inArray(schema.students.classId, classIds)).all()
    .map((s) => ({ ...s, name: `${s.firstName} ${s.lastName}`, period: periodOf.get(s.classId)! }))
    .sort((a, b) => a.period - b.period || a.lastName.localeCompare(b.lastName));
  const assignments = db.select().from(schema.assignments).where(eq(schema.assignments.teacherId, teacherId)).all().sort((a, b) => a.date.localeCompare(b.date));
  const items = db.select().from(schema.assignmentItems).where(inArray(schema.assignmentItems.assignmentId, assignments.map((a) => a.id))).all();
  const graded = db.select().from(schema.gradedItems).where(inArray(schema.gradedItems.studentId, students.map((s) => s.id))).all();
  // graded items per student, in assignment-date order
  const order = new Map(assignments.map((a, i) => [a.id, i]));
  graded.sort((a, b) => order.get(a.assignmentId)! - order.get(b.assignmentId)! || a.itemId.localeCompare(b.itemId, undefined, { numeric: true }));
  const byStudent = new Map<string, GradedItem[]>();
  for (const g of graded) (byStudent.get(g.studentId) ?? byStudent.set(g.studentId, []).get(g.studentId)!).push(g);
  return { teacher, classes, students, assignments, items, graded, byStudent };
}
export type Bundle = ReturnType<typeof getTeacherBundle>;

export const studentsIn = (b: Bundle, period: number | "all") => (period === "all" ? b.students : b.students.filter((s) => s.period === period));
export const studentMastery = (b: Bundle, sid: string, std: string): Mastery => mastery(b.byStudent.get(sid) ?? [], std);

function pctCorrect(items: GradedItem[]) {
  const u = items.filter(counts);
  return u.length ? u.filter((g) => g.correct).length / u.length : null;
}
export const studentAverage = (b: Bundle, sid: string) => pctCorrect(b.byStudent.get(sid) ?? []);

/** Everything the class views need for one period (or all periods). */
export function classStats(b: Bundle, period: number | "all") {
  const studs = studentsIn(b, period);
  const stds = currentStandards();
  const ids = new Set(studs.map((s) => s.id));
  const graded = b.graded.filter((g) => ids.has(g.studentId));
  const avg = pctCorrect(graded) ?? 0;
  const onPace = studs.filter((s) => (studentAverage(b, s.id) ?? 0) >= 0.7).length;
  const byStd = stds.map((s) => {
    const ms = studs.map((st) => studentMastery(b, st.id, s.id));
    return { std: s, avg: pctCorrect(graded.filter((g) => g.standardId === s.id)) ?? 0,
      M: ms.filter((m) => m.level === "M").length, E: ms.filter((m) => m.level === "E").length, N: ms.filter((m) => m.level === "N").length,
      below: ms.filter((m) => m.level !== "M").length };
  });
  const gaps = byStd.filter((s) => s.avg < 0.73); // a class "gap" = standard under 73% correct
  const flaggedStudents = studs.filter((s) => stds.filter((x) => studentMastery(b, s.id, x.id).level === "N").length >= 2).length;
  const pending = graded.filter((g) => !counts(g)).length;
  const quiz = b.assignments.find((a) => a.code === "A6");
  const quizScores = studs.map((s) => pctCorrect((b.byStudent.get(s.id) ?? []).filter((g) => g.assignmentId === quiz?.id))).filter((x): x is number => x != null);
  const quizAvg = quizScores.reduce((a, c) => a + c, 0) / (quizScores.length || 1);
  return { studs, avg, onPace, onPacePct: onPace / (studs.length || 1), byStd, gaps, flaggedStudents, pending, quizScores, quizAvg };
}

/**
 * Gaps closed: a gap is a student × standard that was not mastered (≥ 80%) on the first
 * assignment that taught it. It counts as closed once the most recent graded assignment
 * on that standard is at 80% or better.
 */
export function gapsClosed(b: Bundle) {
  let found = 0, closed = 0;
  for (const s of b.students) for (const std of currentStandards()) {
    const its = (b.byStudent.get(s.id) ?? []).filter((g) => g.standardId === std.id && counts(g));
    if (!its.length) continue;
    const first = its[0].assignmentId, last = its[its.length - 1].assignmentId;
    if (first === last) continue;
    const score = (a: string) => pctCorrect(its.filter((g) => g.assignmentId === a)) ?? 0;
    if (score(first) < 0.8) { found++; if (score(last) >= 0.8) closed++; }
  }
  return { found, closed, rate: found ? closed / found : 0 };
}

/** Students who were strong on a standard but slipped on yesterday's quiz. */
export function slipped(b: Bundle) {
  const quiz = b.assignments.find((a) => a.code === "A6")!;
  const res = currentStandards().map((std) => {
    const who = b.students.filter((s) => {
      const its = (b.byStudent.get(s.id) ?? []).filter((g) => g.standardId === std.id && counts(g));
      const y = its.filter((g) => g.assignmentId === quiz.id), e = its.filter((g) => g.assignmentId !== quiz.id && !g.assignmentId.endsWith("A7"));
      if (!y.length || !e.length) return false;
      return (pctCorrect(e) ?? 0) >= 0.85 && (pctCorrect(y) ?? 1) <= 0.5;
    });
    return { std, who };
  });
  return res.sort((a, b) => b.who.length - a.who.length)[0];
}

export function teacherSummary(b: Bundle) {
  return { items: b.graded.length, hours: hoursSaved(b.graded.length), agreement: agreement(b.graded), gaps: gapsClosed(b),
    unchanged: b.graded.filter((g) => counts(g) && !g.changed).length, reviewed: b.graded.filter(counts).length };
}

/** Share of a class's students at Mastered, per current standard. */
export function masteredShare(b: Bundle, period: number) {
  const st = classStats(b, period);
  return st.byStd.map((s) => s.M / (st.studs.length || 1));
}

export function allTeachers() {
  return db.select().from(schema.teachers).all();
}
export function getSchools() {
  return db.select().from(schema.schools).all();
}
export { levelOf };
