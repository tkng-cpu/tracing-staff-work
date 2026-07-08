# Tasks & Sprints

## Sprint 1 — Database & Core Task Engine ✦ v1 functional milestone
**Goal**: Tasks exist in DB, staff can create/update/delete them, carry-over runs, dashboard shows real data — no login needed.

- [ ] Write and apply migration SQL (tasks, reminders, audit_logs, seed data)
- [ ] Build `/` dashboard page — today's task list (loading / empty / partial / error / ready states)
- [ ] Add Task form — title, due_date, notes → inserts row → list refreshes
- [ ] Status chip component — click cycles pending → in_progress → complete / incomplete → persists to DB
- [ ] Carry-over Edge Function (`carry_over_incomplete_tasks`) — runs on demand for testing
- [ ] Reminder banner — queries `reminders` for today, shows carry-over alert, dismiss button sets `acknowledged = true`
- [ ] Nightly cron trigger on Edge Function (23:55 UTC)
- [ ] Urgency scoring logic in carry-over function (`score_task_urgency`)
- [ ] Audit log write on every status change and carry-over insert
- [ ] All five UI states handled (loading spinner, empty-state copy, partial list, error toast, ready)
- [ ] Deploy to Vercel — public URL, no login wall

**Definition of Done**: Open the live URL → see seeded tasks → add a new task → mark one incomplete → trigger carry-over manually → refresh next-day view → carry-over task and reminder banner appear. Every action persists after hard refresh.

---

## Sprint 2 — Polish & Manager Visibility
**Goal**: App looks portfolio-ready; manager can glance at a summary.

- [ ] Urgency sort on dashboard (score DESC, due_date ASC)
- [ ] Overdue badge on task cards
- [ ] Simple manager view — read-only list of all tasks + statuses for a given date
- [ ] Empty-state illustrations and helpful copy
- [ ] Mobile-responsive layout
- [ ] README / case-study write-up

**Definition of Done**: A recruiter opens the URL on mobile, sees a realistic task list, and understands the product in 30 seconds.

---

## Sprint 3 — Lock It Down (Auth + Per-User Isolation)
**Goal**: Real login, data isolated per user, no anonymous writes.

- [ ] Supabase Auth (email/password or magic link)
- [ ] Replace v1 RLS policies with `auth.uid() = user_id` owner policies
- [ ] Login / signup pages
- [ ] Redirect unauthenticated visitors to login
- [ ] Seed data scoped to demo account
- [ ] Test: user A cannot read user B's tasks

**Definition of Done**: Two test accounts — tasks are fully isolated. Anon visitors see login page only.

---

## Sprint 4 — Notifications (Later)
- Email/SMS reminder via approved provider (high-risk, human approval required before deploy)
- Notification preferences per user

---

## Gantt (which sprint each task lands in)
```
Sprint 1 |████████████████| DB + CRUD + carry-over + deploy
Sprint 2 |████████        | Polish + manager view
Sprint 3 |████████        | Auth + RLS lock-down
Sprint 4 |████            | Email/SMS notifications
```
