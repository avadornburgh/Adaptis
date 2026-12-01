/** POST { period }: draft (or redraft) tomorrow's plan for a class period. */
import { NextResponse } from "next/server";
import { generatePlan } from "@/lib/plan";

export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(req: Request) {
  const { period } = (await req.json()) as { period: number };
  return NextResponse.json(await generatePlan(Number(period)));
}
