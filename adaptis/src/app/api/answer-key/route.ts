/** POST { id, answerKey }: edit one item's answer key during setup review. */
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export async function POST(req: Request) {
  const { id, answerKey } = (await req.json()) as { id: string; answerKey: string };
  if (!answerKey?.trim()) return NextResponse.json({ error: "Answer key can't be empty" }, { status: 400 });
  db.update(schema.assignmentItems).set({ answerKey: answerKey.trim() }).where(eq(schema.assignmentItems.id, id)).run();
  return NextResponse.json({ ok: true });
}
