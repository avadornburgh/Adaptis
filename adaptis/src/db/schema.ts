/**
 * Data model (SQLite via Drizzle ORM).
 *
 *  District ─< School ─< Teacher ─< ClassPeriod ─< Student
 *  Unit ─< Standard
 *  Teacher ─< Assignment ─< AssignmentItem >─ Standard
 *  ScanPage: one uploaded page, routed to a student + assignment by its QR code
 *  GradedItem: the AI's grade for one student's answer to one AssignmentItem,
 *              plus the teacher's review (confirmed / changed)
 *  LessonPlan: the next-morning plan for one class period (Draft → Approved)
 */
import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const districts = sqliteTable("districts", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  state: text("state").notNull(),
});

export const schools = sqliteTable("schools", {
  id: text("id").primaryKey(),
  districtId: text("district_id").notNull().references(() => districts.id),
  name: text("name").notNull(),
});

export const teachers = sqliteTable("teachers", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull().references(() => schools.id),
  name: text("name").notNull(),
  course: text("course").notNull().default("Grade 6 Mathematics"),
});

export const classPeriods = sqliteTable("class_periods", {
  id: text("id").primaryKey(), // e.g. "rivera-3"
  teacherId: text("teacher_id").notNull().references(() => teachers.id),
  period: integer("period").notNull(),
});

export const students = sqliteTable("students", {
  id: text("id").primaryKey(), // e.g. "R301" (fictional)
  classId: text("class_id").notNull().references(() => classPeriods.id),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
});

export const units = sqliteTable("units", {
  number: integer("number").primaryKey(),
  name: text("name").notNull(),
  weeks: text("weeks").notNull(),
  dates: text("dates").notNull(),
});

export const standards = sqliteTable("standards", {
  id: text("id").primaryKey(), // e.g. "NY-6.RP.3c"
  unit: integer("unit").notNull().references(() => units.number),
  name: text("name").notNull(),
  description: text("description").notNull(),
});

export const assignments = sqliteTable("assignments", {
  id: text("id").primaryKey(), // e.g. "rivera-A6"
  teacherId: text("teacher_id").notNull().references(() => teachers.id),
  code: text("code").notNull(),
  title: text("title").notNull(),
  date: text("date").notNull(), // ISO date
  week: text("week").notNull(), // ISO date of the Monday
  status: text("status", { enum: ["draft", "printed", "graded"] }).notNull().default("draft"),
});

export const assignmentItems = sqliteTable("assignment_items", {
  id: text("id").primaryKey(), // e.g. "rivera-A6-3"
  assignmentId: text("assignment_id").notNull().references(() => assignments.id),
  number: integer("number").notNull(),
  prompt: text("prompt").notNull(),
  answerKey: text("answer_key").notNull(),
  standardId: text("standard_id").notNull().references(() => standards.id),
  points: real("points").notNull().default(1),
  /** JSON array of [answer, reason] pairs; used only by the sample grader */
  commonErrors: text("common_errors").notNull().default("[]"),
});

export const scanPages = sqliteTable("scan_pages", {
  id: text("id").primaryKey(),
  jobId: text("job_id").notNull(),
  assignmentId: text("assignment_id"),
  studentId: text("student_id"),
  page: integer("page").notNull().default(1),
  imagePath: text("image_path"), // URL, e.g. /api/uploads/<id>.png
  status: text("status", { enum: ["queued", "routed", "graded", "unreadable"] }).notNull().default("queued"),
  source: text("source", { enum: ["claude", "sample"] }).notNull().default("sample"),
  createdAt: text("created_at").notNull(),
});

export const gradedItems = sqliteTable("graded_items", {
  id: text("id").primaryKey(),
  studentId: text("student_id").notNull().references(() => students.id),
  assignmentId: text("assignment_id").notNull().references(() => assignments.id),
  itemId: text("item_id").notNull().references(() => assignmentItems.id),
  standardId: text("standard_id").notNull().references(() => standards.id),
  scanPageId: text("scan_page_id"),
  answerRead: text("answer_read").notNull(),
  aiCorrect: integer("ai_correct", { mode: "boolean" }).notNull(), // the AI's original call
  correct: integer("correct", { mode: "boolean" }).notNull(), // final grade (after any teacher change)
  partialCredit: real("partial_credit"), // 0–1, null when not applicable
  confidence: real("confidence").notNull(), // 0–1
  reason: text("reason").notNull(),
  flagged: integer("flagged", { mode: "boolean" }).notNull(), // confidence < 0.95
  confirmed: integer("confirmed", { mode: "boolean" }).notNull(), // teacher has approved this grade
  changed: integer("changed", { mode: "boolean" }).notNull().default(false), // teacher changed the AI grade
  gradedAt: text("graded_at").notNull(),
  reviewedAt: text("reviewed_at"),
});

export const lessonPlans = sqliteTable("lesson_plans", {
  id: text("id").primaryKey(), // e.g. "rivera-3-2026-10-16"
  classId: text("class_id").notNull().references(() => classPeriods.id),
  date: text("date").notNull(),
  standardId: text("standard_id").notNull(),
  status: text("status", { enum: ["Draft", "Approved"] }).notNull().default("Draft"),
  source: text("source", { enum: ["claude", "template"] }).notNull().default("template"),
  content: text("content").notNull(), // JSON: PlanContent (see lib/plan.ts)
  approvedAt: text("approved_at"),
  updatedAt: text("updated_at").notNull(),
});

export type Student = typeof students.$inferSelect;
export type GradedItem = typeof gradedItems.$inferSelect;
export type AssignmentItem = typeof assignmentItems.$inferSelect;
export type Assignment = typeof assignments.$inferSelect;
export type Standard = typeof standards.$inferSelect;
