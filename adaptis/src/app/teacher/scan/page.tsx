/** Scan and grade: upload copier scans (or use the samples), watch progress, see results. */
import { hasClaude, MODEL } from "@/lib/claude";
import { ScanClient } from "./ScanClient";

export const dynamic = "force-dynamic";

export default function ScanPage() {
  return <ScanClient live={hasClaude()} model={MODEL} />;
}
