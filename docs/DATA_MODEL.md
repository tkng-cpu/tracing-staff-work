# Data Model

## tasks
| Field | Type | Notes |
|---|---|---|
| id | uuid PK | gen_random_uuid() |
| user_id | uuid nullable | owner-scope at lock-down |
| title | text not null | |
| notes | text | optional detail |
| due_date | date not null | |
| status | text default 'pending' | pending / in_progress / complete / incomplete |
| source | text default 'manual' | manual / carryover |
| parent_task_id | uuid nullable | FK to tasks.id — links carry-over to original |
| urgency_score | numeric | AI field |
| urgency_source | text | AI field source |
| urgency_confidence | numeric | 0–1 |
| urgency_review_status | text default 'unreviewed' | |
| created_at | timestamptz default now() | |

## reminders
| Field | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid nullable | |
| task_id | uuid | FK → tasks.id |
| reminder_date | date not null | date the reminder surfaces |
| message | text | human-readable copy |
| acknowledged | boolean default false | staff dismisses banner |
| created_at | timestamptz default now() | |

## RLS
- v1: permissive SELECT + ALL policies (demo, no login).
- Lock-down sprint: restrict to `auth.uid() = user_id`.

## Relationships
`reminders.task_id → tasks.id`; `tasks.parent_task_id → tasks.id` (self-ref for carry-overs).
