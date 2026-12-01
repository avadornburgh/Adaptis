# Adaptis demo · 6th grade math

**Catch every learning gap the next morning.**

This is a clickable, working demo of Adaptis, a not-for-profit AI teaching assistant for middle schools. Teachers print assignments with a QR code on every page and scan the class set on the school copier. Overnight, Adaptis grades the work, maps each student's gaps to the pacing guide and NY Next Generation standards, and drafts an adapted lesson plan for the next morning. The teacher reviews and approves every grade and every plan.

Everything in it is **fictional sample data**: Lakeview Central School District (NY), two middle schools, four 6th grade math teachers, and 339 students.

---

## Quick start

You need **Node.js 18.18 or newer** (20 or 22 recommended).

```bash
npm install
npm run dev
```

Then open **http://localhost:3000**.

`npm run dev` creates and seeds the SQLite database (`data/adaptis.db`) the first time you run it, so every screen works right away.

| Command | What it does |
|---|---|
| `npm run dev` | Start the app (seeds the database on first run) |
| `npm run reset` | Wipe and re-seed the database. Do this before each pitch. |
| `npm run build && npm start` | Production build, a bit faster for a live demo |
| `npm run typecheck` | TypeScript check |

You can also reset from inside the app: **Settings → Reset demo data**.

## Adding an API key (optional)

Without a key, the app grades with **stored sample results** and drafts plans from **teacher-written templates**, so the demo never breaks. With a key:

- scanned pages are read and graded by Claude (vision), and
- next-morning plans are drafted by Claude.

1. Get a key at https://console.anthropic.com
2. Copy `.env.example` to `.env`
3. Set `ANTHROPIC_API_KEY=sk-ant-...`
4. Restart `npm run dev`

The Scan page and Settings page show which mode you're in. To use a different model, set `ANTHROPIC_MODEL` (default `claude-sonnet-5-5`).

If a Claude call fails (no network, bad key), plans fall back to the template and the page says so.

---

## 3-minute demo script

Run `npm run reset` first. Start on **Teacher → Home**.

**0:00 · Set the scene (20 sec).** "This is Ms. Rivera's morning. Adaptis graded last night's quiz while she slept. It's already telling her how many students slipped on a standard in yesterday's quiz." Point to the hours-saved card.

**0:20 · Print a class set (30 sec).** Go to **Setup & print → Print class set**. Choose *Exit Ticket 7*, *Period 3*. "Every student gets a page with their own QR code." Click a page to show what the code contains. Click **Print class set (PDF)** to download the real PDF.

**0:50 · Upload sample scans (30 sec).** Go to **Scan work → Use sample scans**. Watch "Grading 12 of 28 pages…". Then show the three real scans. For each answer, Adaptis shows what it read, right or wrong, a confidence score, and a one-line reason. "Jordan's second answer is messy, so Adaptis didn't guess. It flagged it."

**1:20 · Review a flagged item (30 sec).** Click **Review flagged items**. Find **Jordan Bailey, Q2**: the scan crop shows "40", but the AI read "46". Click **Change grade to correct**. The message says *Jordan Bailey · NY-6.RP.3c Emerging → Mastered*. "The teacher is always the final grader." Point out the grading-agreement number.

**1:50 · See the gap map update (20 sec).** Click **See the gap map update**. Jordan's NY-6.RP.3c cell is now dark green and outlined. Click any cell to show the graded work behind it.

**2:10 · Approve tomorrow's plan (30 sec).** Go to **Next-morning plan** (Period 3). Start with *Why this plan* and *Open gaps* on the right, then the 10-minute reteach, the small groups by gap (plus an extension group), and the 5-problem practice sets. Edit the reteach text and click **Save changes**. Click **Approve plan**, then **Export PDF**.

**2:40 · Superintendent view (20 sec).** Switch **View as → Superintendent**. Show the live "hours given back" counter and the three pilot targets: ≥50% of gaps closed, ≥25% less grading time, ≥95% grading agreement. Click **One-page board report (PDF)**.

---

## What's in the app

| Screen | Where | What it shows |
|---|---|---|
| Home | `/teacher` | Today's summary ("N students slipped on…"), plan status, on pace, gaps, items graded overnight, items to review, hours saved |
| Classes | `/teacher/classes/[period]` | Class overview, score distribution, benchmarks, weakest standards, standards breakdown, student list, PDF report |
| Gap map | `/teacher/gap-map` | Students × current-unit standards, colored by mastery, filterable by period; click a cell for the graded items |
| Student profile | `/teacher/students/[id]` | Mastery across all 12 standards, trend chart, recent work |
| Scan and grade | `/teacher/scan` | Upload images/PDFs or use the sample scans; QR routing; live progress; results per student |
| Review queue | `/teacher/review` | Items under 95% confidence: scan crop next to the answer key, Approve / Change grade |
| Next-morning plan | `/teacher/plan` | Why this plan, open gaps, editable 10-min reteach, small groups by gap + extension group, practice sets per gap; Draft with Adaptis, approve, export PDF |
| Setup & print | `/teacher/setup` | 6-step onboarding, answer-key review, assignment builder, class-set PDF with QR codes |
| Principal | `/principal` | Mastery by class and standard, gaps closed, hours saved, agreement, pages per week, board report |
| Superintendent | `/superintendent` | District roll-up across 2 schools, progress toward pilot targets, board report |
| Settings | `/settings` | Privacy commitments (FERPA, COPPA, NY Ed Law §2-d), AI mode, reset |

There are no real logins. Use the **View as** switcher in the top bar.

## Rules the app follows

- **Mastery**, per student per standard, uses all graded items tagged to that standard: Mastered ≥ 80%, Emerging 50–79%, Not yet < 50%, No data with fewer than 2 items. (`src/lib/mastery.ts`)
- **Low confidence:** any item graded below 95% confidence is flagged *Needs teacher check* and left out of mastery until the teacher confirms it.
- **Hours saved** = graded items × 1.5 minutes.
- **Grading agreement** = share of reviewed AI grades the teacher left unchanged.
- **Gaps closed:** a gap is a student × standard that wasn't mastered on the first assignment that taught it. It counts as closed when the most recent assignment on that standard is at 80% or better. (`src/lib/queries.ts`)
- **Grading-time reduction** assumes about 6 seconds per item to approve batches plus 45 seconds per flagged item, compared with 1.5 minutes per item by hand. (`src/lib/admin.ts`)
- **Class gap** (on the home screen): a standard where the class is under 73% correct.
- Mastery colors always come with an icon and label: ✓ Mastered, ~ Emerging, ✕ Not yet.

---

## How it works

### File structure

```
src/
  app/                     Next.js App Router pages
    teacher/               home, classes, gap-map, students, scan, review, plan, setup
    principal/  superintendent/  settings/
    api/                   scan, review, plan, print, report, uploads, reset…
  components/              Shell (sidebar + role switcher), ui, charts (Recharts), Modal, ScanCrop, LiveCounter
  db/
    schema.ts              Drizzle data model
    seed.ts                builds data/adaptis.db with fictional data
    index.ts               SQLite connection
  lib/
    sample-data.ts         district, standards, pacing guide, assignments + answer keys
    mastery.ts             mastery rules, hours saved, agreement
    queries.ts             per-teacher read model + class stats
    admin.ts               principal / superintendent roll-ups
    grading.ts             scan → route → grade pipeline (Claude or sample)
    claude.ts              Claude API calls (grading + plan drafting)
    plan.ts                next-morning plan (Claude or template)
    qr.ts                  QR encode/decode + printed routing line
    pdf.ts                 class set, plan, and board report PDFs
public/samples/            3 sample scanned worksheets (real QR codes)
data/                      SQLite database + uploaded scans (git-ignored)
```

### Data model

```
District ─< School ─< Teacher ─< ClassPeriod ─< Student
Unit ─< Standard
Teacher ─< Assignment ─< AssignmentItem >─ Standard      (each item tagged to one standard)
ScanPage        one uploaded page, routed to a student + assignment by its QR code
GradedItem      the AI's grade for one answer: answer as read, aiCorrect, final correct,
                partial credit, confidence, reason, flagged / confirmed / changed
LessonPlan      next-morning plan per class period: Draft → Approved, content as JSON
```

### The grading pipeline (`src/lib/grading.ts`)

1. **Upload.** Images pass straight through. PDFs are split into single pages.
2. **Route.** `jsQR` reads the QR code: `{district, school, teacher, period, student, assignment, page}`. If the QR can't be read (or the page is a PDF), Claude reads the printed `ADAPTIS|…` routing line under the code. This needs an API key.
3. **Grade.** With a key, the page and the answer key go to Claude. A forced tool call (`record_grades`) returns, for each item: answer as read, correct, partial credit, confidence (0–1), and a one-line reason. Without a key, the sample scans use stored results, and other pages are simulated from the student's past accuracy.
4. **Save.** Items under 0.95 confidence are saved as flagged and unconfirmed. Re-scanning a page replaces that student's earlier grades for the assignment.
5. Jobs run in the background inside the server. The Scan page polls `/api/scan/[jobId]` for progress.

**Printing your own class set works too.** Print the PDF from *Setup & print*, write answers by hand, scan the pages as PNG or JPG, and upload them. The QR codes route each page to the right student. With an API key, Claude grades the real handwriting.

### Sample scans

The three images in `public/samples/` copy the printed worksheet layout. They carry real QR codes for Jordan Bailey, Amaya Torres, and Liam Chen (Period 3, Exit Ticket 7). Jordan's answer to Q2 is written messily on purpose so it gets flagged.

## Out of scope

Real logins, real student data, parent and student portals, other subjects and grades, phone scanning, payments, and SIS/LMS integrations.

## Tech

Next.js 14 (App Router) · TypeScript · Tailwind CSS · SQLite (better-sqlite3 + Drizzle ORM) · Anthropic Claude API · qrcode + jsQR + sharp · pdf-lib · Recharts

---

Adaptis, Inc. · Education Law §2-d compliant · Sample data only
