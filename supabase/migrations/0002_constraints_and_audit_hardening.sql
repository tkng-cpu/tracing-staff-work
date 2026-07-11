alter table tasks
  add constraint tasks_status_check
  check (status in ('pending', 'in_progress', 'complete', 'incomplete')) not valid;

alter table tasks validate constraint tasks_status_check;

alter table tasks
  add constraint tasks_source_check
  check (source in ('manual', 'carryover')) not valid;

alter table tasks validate constraint tasks_source_check;

alter table tasks
  add constraint tasks_parent_task_id_fkey
  foreign key (parent_task_id) references tasks(id) on delete set null not valid;

alter table tasks validate constraint tasks_parent_task_id_fkey;

alter table reminders
  add constraint reminders_task_id_fkey
  foreign key (task_id) references tasks(id) on delete cascade not valid;

alter table reminders validate constraint reminders_task_id_fkey;

create unique index if not exists tasks_one_carryover_per_parent_day
  on tasks(parent_task_id, due_date)
  where source = 'carryover' and parent_task_id is not null;

drop policy if exists "audit_logs_v1_write" on audit_logs;
drop policy if exists "audit_logs_v1_insert" on audit_logs;
create policy "audit_logs_v1_insert" on audit_logs for insert with check (true);
