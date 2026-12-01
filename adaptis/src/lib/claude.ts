/**
 * Claude API calls: grading scanned pages (vision) and drafting lesson plans.
 * If ANTHROPIC_API_KEY is not set, callers fall back to stored sample results.
 * Structured output is enforced with a forced tool call, so we always get JSON.
 */
import Anthropic from "@anthropic-ai/sdk";

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
export const hasClaude = () => Boolean(process.env.ANTHROPIC_API_KEY);

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY }));

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------
export type KeyItem = { number: number; prompt: string; answerKey: string; standardId: string };
export type ItemGrade = { number: number; answerRead: string; correct: boolean; partialCredit: number | null; confidence: number; reason: string };
export type PageGrade = { routingLine: string | null; items: ItemGrade[] };

const GRADE_TOOL: Anthropic.Tool = {
  name: "record_grades",
  description: "Record the grade for every item on the scanned worksheet page.",
  input_schema: {
    type: "object",
    properties: {
      routing_line: { type: ["string", "null"], description: "The printed line that starts with ADAPTIS| near the QR code, copied exactly, or null if not visible." },
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            number: { type: "integer" },
            answer_read: { type: "string", description: "The student's final answer exactly as written. Empty string if blank." },
            correct: { type: "boolean" },
            partial_credit: { type: ["number", "null"], description: "0 to 1 if partially correct work deserves credit, else null." },
            confidence: { type: "number", description: "0 to 1: how sure you are that you read the handwriting correctly AND graded it correctly." },
            reason: { type: "string", description: "One short line explaining the grade, e.g. 'Reversed the order of the ratio'." },
          },
          required: ["number", "answer_read", "correct", "partial_credit", "confidence", "reason"],
        },
      },
    },
    required: ["routing_line", "items"],
  },
};

/** Send one page (image or single-page PDF) plus the answer key to Claude. */
export async function gradePageWithClaude(file: { data: Buffer; mediaType: string }, key: KeyItem[] | null): Promise<PageGrade> {
  const source = file.mediaType === "application/pdf"
    ? ({ type: "document", source: { type: "base64", media_type: "application/pdf", data: file.data.toString("base64") } } as const)
    : ({ type: "image", source: { type: "base64", media_type: file.mediaType as "image/png" | "image/jpeg" | "image/webp" | "image/gif", data: file.data.toString("base64") } } as const);

  const keyText = key
    ? key.map((k) => `${k.number}. ${k.prompt}\n   Answer key: ${k.answerKey}   (standard ${k.standardId})`).join("\n")
    : "The answer key was not found because the page could not be routed. Still copy the routing line and read each answer; mark correct=false and confidence=0.";

  const res = await anthropic().messages.create({
    model: MODEL,
    max_tokens: 1500,
    tools: [GRADE_TOOL],
    tool_choice: { type: "tool", name: "record_grades" },
    system:
      "You grade 6th grade math worksheets for a teacher. Read each handwritten final answer carefully. " +
      "Accept mathematically equivalent answers (e.g. 12:15 and 4:5, $3 and 3 dollars, 350 and 350 miles when units are implied). " +
      "Be honest about uncertainty: if handwriting is messy, crossed out, ambiguous, or outside the answer box, lower the confidence below 0.95 " +
      "so the teacher checks it. The teacher reviews every grade.",
    messages: [{ role: "user", content: [source, { type: "text", text: `Answer key for this worksheet:\n${keyText}\n\nGrade every item with the record_grades tool.` }] }],
  });

  const tool = res.content.find((c): c is Anthropic.ToolUseBlock => c.type === "tool_use");
  if (!tool) throw new Error("Claude did not return grades");
  const input = tool.input as { routing_line: string | null; items: { number: number; answer_read: string; correct: boolean; partial_credit: number | null; confidence: number; reason: string }[] };
  return {
    routingLine: input.routing_line,
    items: input.items.map((i) => ({ number: i.number, answerRead: i.answer_read, correct: i.correct, partialCredit: i.partial_credit, confidence: Math.max(0, Math.min(1, i.confidence)), reason: i.reason })),
  };
}

// ---------------------------------------------------------------------------
// Lesson plan drafting
// ---------------------------------------------------------------------------
export type PlanDraftInput = {
  period: number;
  lessonTitle: string;
  reteach: { standardId: string; name: string; description: string; pctCorrect: number; commonErrors: string[] };
  groups: { standardId: string; name: string; size: number; commonErrors: string[] }[];
  practiceStandards: { standardId: string; name: string }[];
};
export type PlanDraft = {
  reteach: { title: string; misconception: string; hook: string; model: string; practice: string; check: string };
  groupFocus: Record<string, string>;
  practice: Record<string, { q: string; a: string }[]>;
};

const PLAN_TOOL: Anthropic.Tool = {
  name: "draft_plan",
  description: "Draft tomorrow morning's adapted lesson plan.",
  input_schema: {
    type: "object",
    properties: {
      reteach: {
        type: "object",
        description: "A 10-minute whole-class reteach.",
        properties: {
          title: { type: "string" }, misconception: { type: "string", description: "What went wrong, in one or two sentences." },
          hook: { type: "string", description: "0–2 min" }, model: { type: "string", description: "2–6 min teacher modeling" },
          practice: { type: "string", description: "6–9 min guided pair practice" }, check: { type: "string", description: "9–10 min exit check" },
        },
        required: ["title", "misconception", "hook", "model", "practice", "check"],
      },
      group_focus: { type: "array", items: { type: "object", properties: { standard_id: { type: "string" }, focus: { type: "string", description: "One short phrase naming what this group works on, e.g. \"Scaling both quantities by the same factor\"." } }, required: ["standard_id", "focus"] } },
      practice_sets: {
        type: "array",
        items: { type: "object", properties: { standard_id: { type: "string" }, problems: { type: "array", minItems: 5, maxItems: 5, items: { type: "object", properties: { q: { type: "string" }, a: { type: "string" } }, required: ["q", "a"] } } }, required: ["standard_id", "problems"] },
      },
    },
    required: ["reteach", "group_focus", "practice_sets"],
  },
};

export async function draftPlanWithClaude(input: PlanDraftInput): Promise<PlanDraft> {
  const res = await anthropic().messages.create({
    model: MODEL,
    max_tokens: 3000,
    tools: [PLAN_TOOL],
    tool_choice: { type: "tool", name: "draft_plan" },
    system: "You are an experienced 6th grade math teacher and instructional coach in New York. Write practical, concrete plans a teacher can run tomorrow morning. Use plain language and specific numbers. Problems must be age-appropriate and have correct answer keys.",
    messages: [{ role: "user", content: `Class: Period ${input.period}, Grade 6 Math. Tomorrow's scheduled lesson from the pacing guide: ${input.lessonTitle}.

Most-missed standard (for a 10-minute whole-class reteach): ${input.reteach.standardId} ${input.reteach.name}: ${input.reteach.description}
Class is ${Math.round(input.reteach.pctCorrect * 100)}% correct. Common errors seen in student work: ${input.reteach.commonErrors.join("; ") || "none recorded"}.

Small groups (one per gap):
${input.groups.map((g) => `- ${g.standardId} ${g.name}: ${g.size} students. Common errors: ${g.commonErrors.join("; ")}`).join("\n")}

Write one 5-problem individual practice set for each of these standards: ${input.practiceStandards.map((p) => `${p.standardId} (${p.name})`).join(", ")}.` }],
  });
  const tool = res.content.find((c): c is Anthropic.ToolUseBlock => c.type === "tool_use");
  if (!tool) throw new Error("Claude did not return a plan");
  const i = tool.input as { reteach: PlanDraft["reteach"]; group_focus: { standard_id: string; focus: string }[]; practice_sets: { standard_id: string; problems: { q: string; a: string }[] }[] };
  return {
    reteach: i.reteach,
    groupFocus: Object.fromEntries(i.group_focus.map((g) => [g.standard_id, g.focus])),
    practice: Object.fromEntries(i.practice_sets.map((p) => [p.standard_id, p.problems.slice(0, 5)])),
  };
}
