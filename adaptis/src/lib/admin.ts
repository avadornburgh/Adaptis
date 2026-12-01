/** Roll-ups for the principal and superintendent views. */
import { allTeachers, classStats, getSchools, getTeacherBundle, teacherSummary, type Bundle } from "./queries";
import { hoursSaved, MINUTES_PER_ITEM } from "./mastery";
import { DISTRICT } from "./sample-data";

/**
 * Grading-time reduction: hand grading takes 1.5 min per item. With Adaptis the teacher
 * spends ~6 seconds per item approving batches plus ~45 seconds per flagged item.
 */
export function timeReduction(items: number, flagged: number) {
  const manual = items * MINUTES_PER_ITEM;
  const withAdaptis = items * 0.1 + flagged * 0.75;
  return manual ? 1 - withAdaptis / manual : 0;
}

export function teacherRollup(b: Bundle) {
  const t = teacherSummary(b);
  return {
    id: b.teacher.id, name: b.teacher.name, classes: b.classes.length, students: b.students.length,
    items: t.items, hours: t.hours, agreement: t.agreement, unchanged: t.unchanged, reviewed: t.reviewed,
    flagged: b.graded.filter((g) => g.flagged).length, gaps: t.gaps,
    classRows: b.classes.map((c) => { const st = classStats(b, c.period); return { teacher: b.teacher.name, teacherId: b.teacher.id, period: c.period, n: st.studs.length, mastered: st.byStd.map((s) => s.M / (st.studs.length || 1)), byStd: st.byStd }; }),
    weekly: weeklyPages(b),
    assignmentsProcessed: b.assignments.filter((a) => a.status === "graded").length,
  };
}

function weeklyPages(b: Bundle) {
  // pages = one per student per graded assignment
  const map = new Map<string, number>();
  for (const a of b.assignments) {
    const students = new Set(b.graded.filter((g) => g.assignmentId === a.id).map((g) => g.studentId)).size;
    if (students) map.set(a.week, (map.get(a.week) ?? 0) + students);
  }
  return map;
}

export function schoolRollup(schoolId: string) {
  const school = getSchools().find((s) => s.id === schoolId)!;
  const teachers = allTeachers().filter((t) => t.schoolId === schoolId).map((t) => teacherRollup(getTeacherBundle(t.id)));
  const sum = (f: (t: (typeof teachers)[number]) => number) => teachers.reduce((a, t) => a + f(t), 0);
  const items = sum((t) => t.items), flagged = sum((t) => t.flagged);
  const weekly = new Map<string, number>();
  teachers.forEach((t) => t.weekly.forEach((v, k) => weekly.set(k, (weekly.get(k) ?? 0) + v)));
  const rows = teachers.flatMap((t) => t.classRows);
  const students = sum((t) => t.students);
  // Grade-wide mastered share per standard
  const overall = rows[0]?.mastered.map((_, i) => rows.reduce((a, r) => a + r.mastered[i] * r.n, 0) / (students || 1)) ?? [];
  // Students by mastery level per standard (for the stacked bars)
  const levels = rows[0]?.byStd.map((s, i) => ({ std: s.std, M: rows.reduce((a, r) => a + r.byStd[i].M, 0), E: rows.reduce((a, r) => a + r.byStd[i].E, 0), N: rows.reduce((a, r) => a + r.byStd[i].N, 0) })) ?? [];
  return {
    school, teachers, rows, overall, levels, students, items, flagged, hours: hoursSaved(items),
    agreement: sum((t) => t.unchanged) / (sum((t) => t.reviewed) || 1),
    gaps: { found: sum((t) => t.gaps.found), closed: sum((t) => t.gaps.closed) },
    timeCut: timeReduction(items, flagged),
    weekly: [...weekly.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([week, pages]) => ({ week, pages })),
    assignmentsProcessed: sum((t) => t.assignmentsProcessed),
  };
}

export function districtRollup() {
  const schools = getSchools().map((s) => schoolRollup(s.id));
  const sum = (f: (s: (typeof schools)[number]) => number) => schools.reduce((a, s) => a + f(s), 0);
  const items = sum((s) => s.items);
  const reviewed = schools.flatMap((s) => s.teachers).reduce((a, t) => a + t.reviewed, 0);
  const unchanged = schools.flatMap((s) => s.teachers).reduce((a, t) => a + t.unchanged, 0);
  const found = sum((s) => s.gaps.found), closed = sum((s) => s.gaps.closed);
  return {
    district: DISTRICT, schools, items, hours: hoursSaved(items), agreement: unchanged / (reviewed || 1),
    gaps: { found, closed, rate: found ? closed / found : 0 }, timeCut: timeReduction(items, sum((s) => s.flagged)),
    teachers: schools.reduce((a, s) => a + s.teachers.length, 0), students: sum((s) => s.students),
  };
}
