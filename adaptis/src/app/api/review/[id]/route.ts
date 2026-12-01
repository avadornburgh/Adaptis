/** POST { action: "approve" | "change" }: teacher confirms or changes a flagged AI grade. */
import { NextResponse } from "next/server";
import { reviewItem } from "@/lib/grading";
import { getTeacherBundle, studentMastery } from "@/lib/queries";
import { LEVEL_NAME } from "@/lib/mastery";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const { action } = (await req.json()) as { action: "approve" | "change" };
  if (action !== "approve" && action !== "change") return NextResponse.json({ error: "Bad action" }, { status: 400 });
  const gi = db.select().from(schema.gradedItems).where(eq(schema.gradedItems.id, params.id)).get();
  if (!gi) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const before = studentMastery(getTeacherBundle(), gi.studentId, gi.standardId);
  reviewItem(params.id, action);
  const after = studentMastery(getTeacherBundle(), gi.studentId, gi.standardId);
  return NextResponse.json({ before: LEVEL_NAME[before.level], after: LEVEL_NAME[after.level], pct: after.pct });
}
