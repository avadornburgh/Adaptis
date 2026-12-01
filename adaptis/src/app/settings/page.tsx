/** Privacy, data and trust. */
import { Card } from "@/components/ui";
import { hasClaude, MODEL } from "@/lib/claude";
import { DISTRICT } from "@/lib/sample-data";
import { ResetButton } from "./ResetButton";

export const dynamic = "force-dynamic";

export default function Settings() {
  return (
    <>
      <h1 className="h1">Settings</h1><p className="muted">Privacy, data and trust</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="h2">How Adaptis protects student data</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li><b>Never sold.</b> Student data is never sold or shared for advertising.</li>
            <li><b>Never used to train outside AI models.</b> Student work is processed only to grade and plan for your class.</li>
            <li><b>Stored in the U.S.</b> All data is stored on servers in the United States.</li>
            <li><b>Deleted at contract end.</b> All student data is deleted when the district contract ends.</li>
            <li><b>Compliant</b> with FERPA, COPPA, and NY Education Law §2-d.</li>
          </ul>
        </Card>
        <Card>
          <h2 className="h2">The teacher is always the final grader</h2>
          <p>Adaptis drafts grades and lesson plans; you approve them. Nothing reaches a student or parent without your approval.</p>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            <li>Grades under 95% confidence go to your review queue and don&apos;t count until you confirm them.</li>
            <li>Every lesson plan starts as a Draft until you click Approve.</li>
            <li>Grading agreement is tracked so the district can see how often teachers change AI grades.</li>
          </ul>
        </Card>
        <Card>
          <h2 className="h2">AI grading</h2>
          {hasClaude()
            ? <p>Live: scanned pages are graded and lesson plans drafted by Claude (<code>{MODEL}</code>).</p>
            : <p className="muted">Sample mode: no <code>ANTHROPIC_API_KEY</code> is set, so grading and lesson drafts use stored sample results. See the README to add a key.</p>}
          <div className="mt-3"><ResetButton /></div>
        </Card>
        <Card>
          <h2 className="h2">Account</h2>
          <table className="w-full"><tbody>
            {[["District", DISTRICT.name], ["School", "Lakeview Middle School"], ["Course", "Grade 6 Mathematics"], ["Sign-in", "District single sign-on (not used in the demo)"]].map(([k, v]) => <tr key={k}><td className="td muted">{k}</td><td className="td">{v}</td></tr>)}
          </tbody></table>
        </Card>
      </div>
    </>
  );
}
