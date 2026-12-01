/** GET ?scope=school|district: current "hours given back" for the live counter. */
import { NextResponse } from "next/server";
import { districtRollup, schoolRollup } from "@/lib/admin";

export const dynamic = "force-dynamic";
export function GET(req: Request) {
  const scope = new URL(req.url).searchParams.get("scope");
  return NextResponse.json({ hours: scope === "district" ? districtRollup().hours : schoolRollup("LMS").hours });
}
