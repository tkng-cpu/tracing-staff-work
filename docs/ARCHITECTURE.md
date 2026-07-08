# Architecture

## Stack
- **Frontend**: Next.js 14 (App Router) on Vercel
- **Backend/DB**: Supabase (Postgres + RLS + Edge Functions)
- **Scheduler**: Supabase Edge Function on a cron trigger (nightly)
- **Styling**: Tailwind CSS

## What to Build Now vs Later
**Now (v1):** Task CRUD, status updates, daily dashboard, nightly carry-over job, reminder banner.
**Next:** Email/SMS reminders, manager view, priority scoring.
**Later:** Per-user auth, team dashboards, AI-generated task summaries.

## Key User Action — End-to-End Flow
1. Staff opens dashboard → app fetches today's tasks from `tasks` table.
2. Staff clicks "Add Task" → form submits → row inserted in `tasks`.
3. Staff clicks status chip → PATCH request → `tasks.status` updated → UI reflects change instantly.
4. At 23:55 nightly → Edge Function queries `tasks` where `status != 'complete'` and `due_date <= today`.
5. Function inserts carry-over records into `tasks` with `date = tomorrow` and `source = 'carryover'`.
6. Next morning, staff opens dashboard → carry-over tasks shown with reminder banner.

## Layer Plan
1. **Data first** — tables, constraints, RLS policies, seed data.
2. **App logic** — CRUD endpoints, status machine, nightly function.
3. **Smart features** — auto-tagging urgency, scoring overdue items (later).

## Why Core Runs Without AI
All task creation, status updates, and carry-overs are pure Postgres + Edge Function logic. AI fields are additive — removing them leaves a fully functional tracker.
