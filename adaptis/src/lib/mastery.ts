/**
 * Mastery rules (from the build prompt):
 *  - Per student per standard, using all graded items tagged to it:
 *    Mastered ≥ 80% correct, Emerging 50–79%, Not yet < 50%, No data if fewer than 2 items.
 *  - Any item graded below 95% confidence is flagged "Needs teacher check" and is
 *    excluded from mastery until the teacher confirms it.
 *  - Hours saved = graded items × 1.5 minutes.
 */
import type { GradedItem } from "@/db/schema";

export const CONFIDENCE_THRESHOLD = 0.95;
export const MINUTES_PER_ITEM = 1.5;

export type Level = "M" | "E" | "N" | "none";
export const LEVEL_NAME: Record<Level, string> = { M: "Mastered", E: "Emerging", N: "Not yet", none: "No data" };
export const LEVEL_ICON: Record<Level, string> = { M: "✓", E: "~", N: "✕", none: "–" };

/** Items count toward mastery unless they are flagged and not yet confirmed. */
export const counts = (g: Pick<GradedItem, "flagged" | "confirmed">) => !g.flagged || g.confirmed;

export function levelOf(pct: number | null, n: number): Level {
  if (n < 2 || pct == null) return "none";
  if (pct >= 0.8) return "M";
  if (pct >= 0.5) return "E";
  return "N";
}

export type Mastery = { level: Level; pct: number | null; n: number; correct: number; pending: number };

/** Mastery for one student on one standard, given that student's graded items. */
export function mastery(items: GradedItem[], standardId: string): Mastery {
  const all = items.filter((g) => g.standardId === standardId);
  const used = all.filter(counts);
  const correct = used.filter((g) => g.correct).length;
  const pct = used.length ? correct / used.length : null;
  return { level: levelOf(pct, used.length), pct, n: used.length, correct, pending: all.length - used.length };
}

export const hoursSaved = (gradedCount: number) => (gradedCount * MINUTES_PER_ITEM) / 60;

/** Share of reviewed AI grades the teacher left unchanged (target ≥ 95%). */
export function agreement(items: Pick<GradedItem, "flagged" | "confirmed" | "changed">[]) {
  const reviewed = items.filter(counts);
  return reviewed.length ? reviewed.filter((g) => !g.changed).length / reviewed.length : 1;
}

export const pct = (x: number | null | undefined, digits = 0) => (x == null || Number.isNaN(x) ? "–" : `${(x * 100).toFixed(digits)}%`);
