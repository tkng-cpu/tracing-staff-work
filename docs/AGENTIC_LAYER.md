# Agentic Layer

## Risk Levels & Actions

### Low — Auto-execute
- Score and re-rank tasks nightly (rule-based urgency).
- Tag carry-over source on duplicated task rows.
- Mark reminder as `acknowledged` when staff dismisses banner.

### Medium — Light approval (staff confirms)
- Create carry-over task for the next day (Edge Function proposes; runs automatically in v1 because it's internal-only, no external side-effect).

### High — Approval required (not in v1)
- Send email/SMS reminder to staff member.

### Critical — Human only
- Delete all tasks for a date range.
- Any external communication on behalf of the manager.

## Named Tools
| Tool | Action | Risk |
|---|---|---|
| `carry_over_incomplete_tasks` | Query + insert carry-over rows | Medium |
| `score_task_urgency` | Update urgency_score fields | Low |
| `acknowledge_reminder` | Set reminders.acknowledged = true | Low |
| `send_reminder_email` | Trigger email provider (later) | High |

## Audit Log Fields
`id, actor (system/user_id), tool_name, target_table, target_id, action, payload_json, created_at`

## v1 vs Later
- **v1**: carry_over + score_urgency run automatically server-side nightly.
- **Later**: email/SMS via approved provider with human approval step.
