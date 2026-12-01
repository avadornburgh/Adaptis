/** POST: grade the bundled sample scans (Period 3, Exit Ticket 7). */
import { NextResponse } from "next/server";
import { startSampleJob } from "@/lib/grading";

export const runtime = "nodejs";
export function POST() {
  return NextResponse.json({ jobId: startSampleJob().id });
}
