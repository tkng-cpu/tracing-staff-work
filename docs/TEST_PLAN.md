# Test Plan

## V1 Success Scenario (manual)
1. Open live URL — dashboard loads with seeded tasks. ✓ (ready state)
2. Click "Add Task" → enter "Send weekly report", due today → submit. Task appears in list immediately.
3. Click status chip on new task → cycles to `in_progress`. Refresh page — status persists.
4. Click status chip again → set to `incomplete`. Refresh — still `incomplete`.
5. Trigger carry-over function (via Supabase dashboard or test endpoint). Check `tasks` table — a new row exists with `source = 'carryover'` and `due_date = tomorrow`.
6. Check `reminders` table — a row for tomorrow's date references the carry-over task.
7. Change system date filter to tomorrow (or advance date param in URL). Dashboard shows carry-over task + reminder banner.
8. Click "Dismiss" on banner — `reminders.acknowledged` flips to `true`. Banner disappears on refresh.
9. Check `audit_logs` — entries exist for task create, status changes, carry-over insert, reminder ack.

## Empty State
- Delete all tasks → dashboard shows "No tasks yet" copy with Add Task CTA (not a blank white screen).

## Error Cases
- Submit Add Task with empty title → inline validation error, no DB write.
- Supabase offline → error toast "Could not save. Try again.", form data preserved.
- Carry-over function with zero incomplete tasks → completes silently, no errors, no duplicate rows.

## Permissions Check (Sprint 3)
- Log in as User A, create a task. Log out. Log in as User B. User B sees zero tasks. Pass = isolated.
