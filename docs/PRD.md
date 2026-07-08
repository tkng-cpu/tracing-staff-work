# PRD — Tracing Staff Work

## Problem
Staff leave tasks incomplete at end of day. The manager has to manually remind them the next morning, which is inefficient and easy to forget on both sides.

## Target User
A single staff member (and their manager) at a small business who needs a self-service way to track daily tasks and stay accountable.

## Core Objects
- **Task** — the unit of work (title, due date, status, notes)
- **WorkDay** — a daily snapshot grouping tasks for a given date
- **Reminder** — a logged nudge sent when tasks carry over incomplete

## MVP Must-Haves
- [ ] Staff can create a task with title, due date, and optional notes
- [ ] Staff can mark a task as In Progress, Complete, or Incomplete
- [ ] Dashboard shows today's tasks and their statuses at a glance
- [ ] Overnight job detects incomplete tasks and creates next-day carry-over records
- [ ] Reminder banner appears on the dashboard showing carried-over tasks
- [ ] Demo loads with seed data — no login required to view

## Non-Goals (v1)
- Multi-staff / team management
- Email or SMS notifications (banner only for now)
- File attachments
- Time-tracking / hour logging
- Mobile app

## Success Criteria
A staff member opens the app, sees today's task list, marks two tasks complete and leaves one incomplete. The next morning they open the app and see that incomplete task highlighted as a carry-over with a reminder banner — without anyone telling them to finish it.

## Definition of Done
Pass: the carry-over task appears automatically the next day and the banner is visible. Every button persists real data. No dead UI.
