/** POST { title, items[] }: save a new assignment from the builder. */
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { DEMO_TEACHER, DEMO_TODAY } from "@/lib/sample-data";

type In = { title: string; items: { number: number; prompt: string; answerKey: string; standardId: string }[] };
export async function POST(req: Request) {
  const { title, items } = (await req.json()) as In;
  if (!title?.trim() || !items?.length || items.some((i) => !i.prompt?.trim() || !i.answerKey?.trim())) return NextResponse.json({ error: "Every question needs a prompt and an answer key" }, { status: 400 });
  const n = db.select().from(schema.assignments).all().filter((a) => a.teacherId === DEMO_TEACHER).length + 1;
  const code = `C${n}`, id = `${DEMO_TEACHER}-${code}`;
  db.transaction((tx) => {
    tx.insert(schema.assignments).values({ id, teacherId: DEMO_TEACHER, code, title: title.trim(), date: DEMO_TODAY, week: "2026-10-12", status: "draft" }).run();
    items.forEach((it, k) => tx.insert(schema.assignmentItems).values({ id: `${id}-${k + 1}`, assignmentId: id, number: k + 1, prompt: it.prompt.trim(), answerKey: it.answerKey.trim(), standardId: it.standardId }).run());
  });
  return NextResponse.json({ id });
}
