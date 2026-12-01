/** GET ?student=&std=: the graded items behind one gap-map cell. */
import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { counts } from "@/lib/mastery";

export const dynamic = "force-dynamic";
export function GET(req: Request) {
  const u = new URL(req.url);
  const sid = u.searchParams.get("student")!, std = u.searchParams.get("std")!;
  const rows = db.select({ g: schema.gradedItems, i: schema.assignmentItems, a: schema.assignments })
    .from(schema.gradedItems)
    .innerJoin(schema.assignmentItems, eq(schema.gradedItems.itemId, schema.assignmentItems.id))
    .innerJoin(schema.assignments, eq(schema.gradedItems.assignmentId, schema.assignments.id))
    .where(and(eq(schema.gradedItems.studentId, sid), eq(schema.gradedItems.standardId, std))).all()
    .sort((x, y) => x.a.date.localeCompare(y.a.date) || x.i.number - y.i.number);
  return NextResponse.json({
    items: rows.map(({ g, i, a }) => ({
      assignment: a.title, date: new Date(a.date + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      prompt: i.prompt, answerRead: g.answerRead, answerKey: i.answerKey, correct: g.correct, counts: counts(g), changed: g.changed, confidence: g.confidence,
    })),
  });
}
