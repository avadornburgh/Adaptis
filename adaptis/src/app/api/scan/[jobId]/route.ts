/** GET: progress and results for a grading job. */
import { NextResponse } from "next/server";
import { jobs } from "@/lib/grading";

export const dynamic = "force-dynamic";
export function GET(_: Request, { params }: { params: { jobId: string } }) {
  const job = jobs.get(params.jobId);
  if (!job) return NextResponse.json({ error: "Job not found (the server may have restarted)" }, { status: 404 });
  return NextResponse.json(job);
}
