# Security

## Secret Handling
- Supabase service-role key lives only in Vercel env vars and Edge Function secrets — never in frontend code or client bundle.
- All client calls use the anon key with RLS as the permission boundary.

## Permission Model
- **v1 (demo)**: Permissive RLS — any visitor can read/write. Safe because no personal data yet.
- **Lock-down sprint**: RLS policies restrict every row to `auth.uid() = user_id`. Anon reads removed.
- Agent (Edge Function) runs with service-role only for the nightly cron — scoped to `carry_over_incomplete_tasks` and `score_task_urgency` tools only.

## Approved-Tools Rule
Edge Functions call only named, reviewed Supabase queries. No `eval`, no dynamic SQL, no `run_any` pattern.

## Audit Principle
Every meaningful state change (task created, status changed, carry-over inserted, reminder acknowledged) writes a row to `audit_logs` with actor, tool, target, and timestamp. Logs are append-only — no delete policy on `audit_logs`.

## What to Do If Unsure
If adding email/SMS: stop, involve a human to review the outbound integration before deploying.
