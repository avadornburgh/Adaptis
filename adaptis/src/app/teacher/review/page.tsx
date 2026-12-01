/** Review queue: every item graded below 95% confidence, side by side with the answer key. */
import { db, schema } from "@/db";
import { eq, inArray } from "drizzle-orm";
import { getTeacherBundle } from "@/lib/queries";
import { agreement, counts } from "@/lib/mastery";
import { ReviewClient, type ReviewCard } from "./ReviewClient";

export const dynamic = "force-dynamic";

export default function ReviewPage() {
  const b = getTeacherBundle();
  const pending = b.graded.filter((g) => !counts(g));
  const pages = pending.some((g) => g.scanPageId)
    ? db.select().from(schema.scanPages).where(inArray(schema.scanPages.id, pending.map((g) => g.scanPageId!).filter(Boolean))).all()
    : [];
  const cards: ReviewCard[] = pending.map((g) => {
    const s = b.students.find((x) => x.id === g.studentId)!;
    const a = b.assignments.find((x) => x.id === g.assignmentId)!;
    const item = b.items.find((x) => x.id === g.itemId)!;
    return {
      id: g.id, studentId: s.id, student: s.name, period: s.period, assignment: a.title, number: item.number,
      itemCount: b.items.filter((x) => x.assignmentId === a.id).length, standardId: g.standardId, prompt: item.prompt, answerKey: item.answerKey,
      answerRead: g.answerRead, aiCorrect: g.aiCorrect, confidence: g.confidence, reason: g.reason,
      imagePath: pages.find((p) => p.id === g.scanPageId)?.imagePath ?? null,
    };
  });
  const reviewedToday = db.select().from(schema.gradedItems).where(eq(schema.gradedItems.flagged, true)).all()
    .filter((g) => g.reviewedAt && g.reviewedAt > new Date(Date.now() - 864e5).toISOString() && b.byStudent.has(g.studentId)).length;
  return <ReviewClient cards={cards} agreement={agreement(b.graded)} reviewedToday={reviewedToday} />;
}
