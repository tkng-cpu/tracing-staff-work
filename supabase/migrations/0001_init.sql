create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  title text not null,
  notes text,
  due_date date not null,
  status text not null default 'pending',
  source text not null default 'manual',
  parent_task_id uuid,
  urgency_score numeric default 0,
  urgency_source text,
  urgency_confidence numeric,
  urgency_review_status text default 'unreviewed',
  created_at timestamptz not null default now()
);

alter table tasks enable row level security;
drop policy if exists "tasks_v1_read" on tasks;
create policy "tasks_v1_read" on tasks for select using (true);
drop policy if exists "tasks_v1_write" on tasks;
create policy "tasks_v1_write" on tasks for all using (true) with check (true);

create table if not exists reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  task_id uuid,
  reminder_date date not null,
  message text,
  acknowledged boolean not null default false,
  created_at timestamptz not null default now()
);

alter table reminders enable row level security;
drop policy if exists "reminders_v1_read" on reminders;
create policy "reminders_v1_read" on reminders for select using (true);
drop policy if exists "reminders_v1_write" on reminders;
create policy "reminders_v1_write" on reminders for all using (true) with check (true);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  actor text,
  tool_name text,
  target_table text,
  target_id uuid,
  action text,
  payload_json jsonb,
  created_at timestamptz not null default now()
);

alter table audit_logs enable row level security;
drop policy if exists "audit_logs_v1_read" on audit_logs;
create policy "audit_logs_v1_read" on audit_logs for select using (true);
drop policy if exists "audit_logs_v1_write" on audit_logs;
create policy "audit_logs_v1_write" on audit_logs for all using (true) with check (true);

insert into tasks (id, title, notes, due_date, status, source, urgency_score, urgency_source, urgency_confidence, urgency_review_status)
values
  (gen_random_uuid(), 'Send weekly sales report to manager', 'Include figures from Monday to Friday', current_date, 'complete', 'manual', 0.0, 'rule:status_complete', 1.0, 'unreviewed'),
  (gen_random_uuid(), 'Follow up with client on invoice #1042', 'Client said they would pay by end of week', current_date - 1, 'incomplete', 'manual', 0.8, 'rule:overdue_days=1', 1.0, 'unreviewed'),
  (gen_random_uuid(), 'Update product inventory spreadsheet', null, current_date, 'in_progress', 'manual', 0.1, 'rule:status_in_progress', 1.0, 'unreviewed'),
  (gen_random_uuid(), 'Prepare meeting agenda for Monday', 'Cover Q3 targets and team updates', current_date + 1, 'pending', 'manual', 0.0, 'rule:not_due_yet', 1.0, 'unreviewed'),
  (gen_random_uuid(), 'Reply to supplier email about stock delay', 'Supplier emailed 2 days ago', current_date - 2, 'incomplete', 'carryover', 1.0, 'rule:overdue_days=2', 1.0, 'unreviewed');

insert into reminders (task_id, reminder_date, message, acknowledged)
select id, current_date, 'Carried over from yesterday — please complete: ' || title, false
from tasks
where status = 'incomplete' and source = 'carryover';