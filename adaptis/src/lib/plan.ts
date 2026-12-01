/**
 * Next-morning plan.
 * For tomorrow's scheduled lesson, Adaptis drafts:
 *   - a 10-minute whole-class reteach on the standard most students missed,
 *   - "why this plan" and the class's open gaps (students below 50% on a standard),
 *   - small groups by gap, plus an extension group for students who have mastered the unit,
 *   - a 5-problem practice set for each gap standard.
 * Claude writes the content when an API key is set; otherwise teacher-written
 * templates are used. The teacher edits and approves (Draft → Approved).
 */
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { classStats, currentStandards, getTeacherBundle, studentAverage, studentMastery, type Bundle } from "./queries";
import { draftPlanWithClaude, hasClaude } from "./claude";
import { counts, type Level } from "./mastery";
import { TOMORROW_LESSON, DEMO_TEACHER } from "./sample-data";

export type PlanGroup = { label: string; name: string; focus: string; students: { id: string; name: string; level: Level }[]; extension?: boolean };
export type PlanContent = {
  lesson: { date: string; title: string; unit: string };
  reteach: { standardId: string; standardDescription: string; pctCorrect: number; notMastered: number; classSize: number; text: string };
  summary: string;
  why: { headline: string; detail: string };
  openGaps: { standardId: string; name: string; students: number }[];
  groups: PlanGroup[];
  practiceSets: { standardId: string; title: string; problems: { q: string; a: string }[] }[];
};

// ---- Teacher-written fallback content ----
const RETEACH: Record<string, { hook: string; model: string; practice: string; check: string }> = {
  "NY-6.RP.1": { hook: "Show 9 cats and 6 dogs. Ask: is \"cats to dogs\" the same as \"dogs to cats\"? Take a quick hands-up vote.", model: "Underline the first noun and circle the second in each prompt. Write the ratio in the same order, then simplify. Model 3 examples.", practice: "Pairs get 4 cards; one writes the ratio, the other checks the order out loud.", check: "Whiteboards: \"For every 5 students there is 1 teacher. Teachers to students?\"" },
  "NY-6.RP.2": { hook: "$15 for 5 pounds of apples. Is one pound more or less than $15? Why?", model: "Use a double number line: 0–5 pounds over $0–$15. Find 1 pound by dividing both by 5. Label the unit rate \"$3 per pound\".", practice: "Pairs compare two unit prices and decide the better buy.", check: "\"12 feet in 4 minutes. Feet per minute?\"" },
  "NY-6.RP.3a": { hook: "Show a lemonade table where someone added 6 to both columns. Would it taste the same?", model: "Draw arrows for \"×2\" and \"×5\" across a ratio table. Check each row by simplifying back to the first ratio.", practice: "Pairs complete two tables and plot the points to see a straight line.", check: "\"4:6 = 10:___\"" },
  "NY-6.RP.3b": { hook: "A pump moves 20 gallons in 5 minutes. Predict 12 minutes before calculating.", model: "Two steps on a tape diagram: find gallons per minute (20 ÷ 5 = 4), then scale (4 × 12 = 48).", practice: "Pairs solve one speed problem and one pricing problem; each explains one step.", check: "\"A bike goes 36 miles in 3 hours. How far in 5 hours?\"" },
  "NY-6.RP.3c": { hook: "Your phone is at 30% and has 12 hours left. How long does a full charge last? Take quick guesses.", model: "Draw a tape diagram in 10 equal parts. Shade 3 parts = 12, so each part = 4 and the whole = 40. Connect it to a double number line: 0–30%–100% over 0–12–40.", practice: "Pairs solve \"18 is 45% of what number?\" and \"What is 35% of 60?\" Each partner explains one diagram.", check: "Whiteboards: \"15 is 25% of ___\". Note who still multiplies 15 × 0.25." },
};
const GROUP_FOCUS: Record<string, string> = {
  "NY-6.RP.1": "Writing ratios in the order the question asks",
  "NY-6.RP.2": "Divide by the \"per\" quantity to get the unit rate",
  "NY-6.RP.3a": "Scaling both quantities by the same factor",
  "NY-6.RP.3b": "Find the unit rate first, then scale",
  "NY-6.RP.3c": "Finding the whole from a part and a percent",
};
const PRACTICE_SETS: Record<string, { title: string; problems: [string, string][] }> = {
  "NY-6.RP.1": { title: "Ratio language practice", problems: [["A class has 14 girls and 10 boys. Write the ratio of boys to girls in simplest form.", "5:7"], ["For every 3 red marbles there are 5 blue. What is the ratio of blue to all marbles?", "5:8"], ["A team won 12 games and lost 8. Write the ratio of losses to wins.", "2:3"], ["Describe the ratio 4:1 of apples to oranges in words.", "4 apples for every 1 orange"], ["A bag has 6 green and 9 yellow candies. Ratio of green to yellow?", "2:3"]] },
  "NY-6.RP.2": { title: "Unit rates practice", problems: [["6 tickets cost $42. What is the price per ticket?", "$7"], ["A plane flies 1,200 miles in 3 hours. What is its speed?", "400 mph"], ["18 cups of flour make 6 batches. Flour per batch?", "3 cups"], ["Write the unit rate for 5 laps in 2 minutes.", "2.5 laps per minute"], ["Which is the better buy: 4 lbs for $6.00 or 6 lbs for $8.40? Show the unit rate.", "6 lbs for $8.40 ($1.40/lb)"]] },
  "NY-6.RP.3a": { title: "Ratio tables practice", problems: [["A recipe uses 3 cups flour for every 2 cups sugar. How much flour for 8 cups of sugar?", "12 cups"], ["Complete the table: 2:7 = 6:___ = ___:35", "21; 10"], ["Are 4:10 and 6:15 equivalent ratios? Explain.", "Yes, both are 2:5"], ["A smoothie uses 2 cups mango for every 5 cups juice. With 14 cups of mango, how much juice?", "35 cups"], ["The points (3, 4) and (6, 8) are on a ratio graph. Name the next two points.", "(9, 12), (12, 16)"]] },
  "NY-6.RP.3b": { title: "Rate problems practice", problems: [["A car travels 150 miles in 2.5 hours. How far in 6 hours at the same rate?", "360 miles"], ["A map scale is 1 inch = 25 miles. How many miles is 4.5 inches?", "112.5 miles"], ["A printer prints 60 pages in 4 minutes. How long for 210 pages?", "14 minutes"], ["Maya earns $84 for 6 hours of work. How much for 10 hours?", "$140"], ["A pump fills 18 gallons in 3 minutes. How many gallons in 11 minutes?", "66 gallons"]] },
  "NY-6.RP.3c": { title: "Percent of a quantity practice", problems: [["What is 35% of 80?", "28"], ["15 is 25% of what number?", "60"], ["A $45 game is 20% off. How much do you save?", "$9"], ["24 out of 30 students passed. What percent passed?", "80%"], ["18 is 40% of what number?", "45"]] },
};

const fmt = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
export const reteachText = (r: { hook: string; model: string; practice: string; check: string }) =>
  `0–2 min · Hook: ${r.hook}\n2–6 min · Model: ${r.model}\n6–9 min · Guided practice: ${r.practice}\n9–10 min · Exit check: ${r.check}`;

/** Work out who needs what from the current mastery data. */
function analyze(b: Bundle, period: number) {
  const st = classStats(b, period);
  const stds = currentStandards();
  const reteach = [...st.byStd].sort((x, y) => x.avg - y.avg)[0];
  const ids = new Set(st.studs.map((s) => s.id));

  // Most recent assignment that tested the reteach standard, and who missed every item on it
  const asg = [...b.assignments].reverse().find((a) => b.graded.some((g) => g.assignmentId === a.id && g.standardId === reteach.std.id && ids.has(g.studentId)))!;
  const missedAll = st.studs.filter((s) => {
    const its = (b.byStudent.get(s.id) ?? []).filter((g) => g.assignmentId === asg.id && g.standardId === reteach.std.id && counts(g));
    return its.length > 0 && its.every((g) => !g.correct);
  }).length;

  const openGaps = st.byStd.filter((s) => s.N > 0).sort((x, y) => y.N - x.N).map((s) => ({ standardId: s.std.id, name: s.std.name, students: s.N }));

  // Each student goes into the group for their weakest unmastered standard
  const groups = new Map<string, { id: string; name: string; level: Level }[]>();
  for (const s of st.studs) {
    const ms = stds.map((x) => ({ std: x.id, ...studentMastery(b, s.id, x.id) })).filter((m) => m.level === "N" || m.level === "E").sort((a, c) => (a.pct ?? 0) - (c.pct ?? 0));
    const g = ms.find((m) => m.level === "N") ?? ms.find((m) => (m.pct ?? 1) < 0.7);
    if (g) (groups.get(g.std) ?? groups.set(g.std, []).get(g.std)!).push({ id: s.id, name: s.name, level: g.level });
  }
  const gapGroups = [...groups.entries()].sort((a, c) => c[1].length - a[1].length).slice(0, 2);
  // Extension: students who have mastered every standard in the unit
  const extension = st.studs.filter((s) => stds.every((x) => studentMastery(b, s.id, x.id).level === "M"))
    .sort((a, c) => (studentAverage(b, c.id) ?? 0) - (studentAverage(b, a.id) ?? 0)).slice(0, 5);

  // Most common wrong-answer reasons per standard (context for Claude)
  const errors = (std: string) => {
    const tally = new Map<string, number>();
    b.graded.filter((g) => ids.has(g.studentId) && g.standardId === std && !g.correct).forEach((g) => tally.set(g.reason, (tally.get(g.reason) ?? 0) + 1));
    return [...tally.entries()].sort((a, c) => c[1] - a[1]).slice(0, 3).map(([r, n]) => `${r} (${n}×)`);
  };
  return { st, reteach, asg, missedAll, openGaps, gapGroups, extension, errors };
}

export async function generatePlan(period: number, teacherId = DEMO_TEACHER): Promise<{ id: string; content: PlanContent; source: "claude" | "template"; error?: string }> {
  const b = getTeacherBundle(teacherId);
  const { st, reteach, asg, missedAll, openGaps, gapGroups, extension, errors } = analyze(b, period);
  const stdOf = (id: string) => currentStandards().find((s) => s.id === id)!;
  const practiceStds = [...new Set([reteach.std.id, ...gapGroups.map(([s]) => s)])].slice(0, 3);

  let source: "claude" | "template" = "template";
  let error: string | undefined;
  let draft: Awaited<ReturnType<typeof draftPlanWithClaude>> | null = null;
  if (hasClaude()) {
    try {
      draft = await draftPlanWithClaude({
        period, lessonTitle: TOMORROW_LESSON.title,
        reteach: { standardId: reteach.std.id, name: reteach.std.name, description: reteach.std.description, pctCorrect: reteach.avg, commonErrors: errors(reteach.std.id) },
        groups: gapGroups.map(([std, m]) => ({ standardId: std, name: stdOf(std).name, size: m.length, commonErrors: errors(std) })),
        practiceStandards: practiceStds.map((s) => ({ standardId: s, name: stdOf(s).name })),
      });
      source = "claude";
    } catch (e) { error = `Claude was unavailable, so a template plan was used (${(e as Error).message}).`; }
  }

  const n = st.studs.length, name = reteach.std.name.toLowerCase();
  const second = gapGroups.find(([s]) => s !== reteach.std.id);
  const lead = reteach.below > n / 2 ? `Most of the class (${reteach.below} of ${n}) hasn't mastered ${name} yet` : `${reteach.below} of ${n} students haven't mastered ${name} yet`;
  const summary = `${lead}${second ? `, while a smaller group is still shaky on ${stdOf(second[0]).name.toLowerCase()}` : ""}. Tomorrow starts with a 10-minute reteach on ${name}, then splits into ${gapGroups.length} gap group${gapGroups.length === 1 ? "" : "s"}${extension.length ? " and an extension group" : ""}.`;
  const why = missedAll >= 3
    ? { headline: `${missedAll} students missed every ${reteach.std.id} item`, detail: `On ${asg.title} (${fmt(asg.date)}).` }
    : { headline: `${reteach.below} students haven't mastered ${reteach.std.id}`, detail: `Period ${period} is ${Math.round(reteach.avg * 100)}% correct on it so far.` };

  const content: PlanContent = {
    lesson: { date: TOMORROW_LESSON.date, title: TOMORROW_LESSON.title, unit: "Unit 1 · Ratios & Rates" },
    reteach: {
      standardId: reteach.std.id, standardDescription: reteach.std.description, pctCorrect: reteach.avg, notMastered: reteach.below, classSize: n,
      text: draft ? `${draft.reteach.misconception}\n\n${reteachText(draft.reteach)}` : reteachText(RETEACH[reteach.std.id]),
    },
    summary, why, openGaps,
    groups: [
      ...gapGroups.map(([std, students], i) => ({ label: `Group ${String.fromCharCode(65 + i)}`, name: stdOf(std).name, focus: draft?.groupFocus[std] ?? GROUP_FOCUS[std], students })),
      ...(extension.length ? [{ label: "Extension", name: "Multi-step rates", focus: "Two-step rate problems with unit conversion", students: extension.map((s) => ({ id: s.id, name: s.name, level: "M" as Level })), extension: true }] : []),
    ],
    practiceSets: practiceStds.map((std) => ({
      standardId: std, title: `${stdOf(std).name} practice`,
      problems: draft?.practice[std]?.length ? draft.practice[std] : PRACTICE_SETS[std].problems.map(([q, a]) => ({ q, a })),
    })),
  };

  const classId = `${teacherId}-${period}`;
  const id = `${classId}-${TOMORROW_LESSON.date}`;
  const now = new Date().toISOString();
  db.insert(schema.lessonPlans).values({ id, classId, date: TOMORROW_LESSON.date, standardId: reteach.std.id, status: "Draft", source, content: JSON.stringify(content), updatedAt: now })
    .onConflictDoUpdate({ target: schema.lessonPlans.id, set: { status: "Draft", source, standardId: reteach.std.id, content: JSON.stringify(content), approvedAt: null, updatedAt: now } }).run();
  return { id, content, source, error };
}

export function getPlan(period: number, teacherId = DEMO_TEACHER) {
  return db.select().from(schema.lessonPlans).where(and(eq(schema.lessonPlans.classId, `${teacherId}-${period}`), eq(schema.lessonPlans.date, TOMORROW_LESSON.date))).get();
}
