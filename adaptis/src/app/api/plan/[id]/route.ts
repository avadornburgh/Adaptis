/** PATCH { content? , status? }: save teacher edits or approve the plan. Any edit returns it to Draft. */
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const body = (await req.json()) as { content?: unknown; status?: "Draft" | "Approved" };
  const now = new Date().toISOString();
  const set: Partial<typeof schema.lessonPlans.$inferInsert> = { updatedAt: now };
  if (body.content) Object.assign(set, { content: JSON.stringify(body.content), status: "Draft", approvedAt: null });
  if (body.status) Object.assign(set, { status: body.status, approvedAt: body.status === "Approved" ? now : null });
  db.update(schema.lessonPlans).set(set).where(eq(schema.lessonPlans.id, params.id)).run();
  return NextResponse.json({ ok: true, approvedAt: set.approvedAt ?? null });
}
