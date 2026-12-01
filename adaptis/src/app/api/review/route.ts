/** GET: number of items waiting in the demo teacher's review queue (sidebar badge). */
import { NextResponse } from "next/server";
import { getTeacherBundle } from "@/lib/queries";
import { counts } from "@/lib/mastery";

export const dynamic = "force-dynamic";
export function GET() {
  const b = getTeacherBundle();
  return NextResponse.json({ pending: b.graded.filter((g) => !counts(g)).length });
}
