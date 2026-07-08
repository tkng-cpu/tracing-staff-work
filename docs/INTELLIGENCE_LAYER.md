# Intelligence Layer

## Messy Inputs
- Free-text task titles ("follow up w/ client re invoice")
- No category or priority set by staff
- Varying due dates, sometimes missing context

## Auto-Structure Schema (v1 rule-based)
```json
{
  "task_id": "uuid",
  "urgency_score": 0.85,
  "urgency_source": "rule:overdue_days=2",
  "urgency_confidence": 1.0,
  "urgency_review_status": "unreviewed"
}
```

## Events to Track
- Task created
- Status changed (and to what)
- Task carried over (count of consecutive carryovers)
- Reminder acknowledged

## Scoring Rules (v1 — rule-based, no AI yet)
| Condition | Score bump |
|---|---|
| Overdue by 1 day | +0.3 |
| Overdue by 2+ days | +0.6 |
| Carried over 2+ times | +0.2 |
| Status = incomplete | +0.1 |
Max score = 1.0 (clamped).

## What Gets Ranked
Dashboard sorts tasks by `urgency_score DESC`, then `due_date ASC`.

## v1 vs Later
- **v1**: Rule-based scoring, stored in `urgency_score`.
- **Later**: LLM reads title + notes, suggests priority label, stored with `confidence` + `review_status`.
