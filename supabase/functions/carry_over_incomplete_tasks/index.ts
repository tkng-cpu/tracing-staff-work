import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

type Task = {
  id: string;
  user_id: string | null;
  title: string;
  notes: string | null;
  due_date: string;
  status: string;
  source: string;
};

function toISODate(date: Date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDaysISO(value: string, days: number) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return toISODate(date);
}

function scoreTaskUrgency(task: Pick<Task, "due_date" | "status" | "source">, asOfDate: string) {
  const due = new Date(`${task.due_date}T00:00:00.000Z`).getTime();
  const asOf = new Date(`${asOfDate}T00:00:00.000Z`).getTime();
  const overdueDays = Math.floor((asOf - due) / 86_400_000);
  const sources: string[] = [];
  let score = 0;

  if (overdueDays >= 2) {
    score += 0.6;
    sources.push(`overdue_days=${overdueDays}`);
  } else if (overdueDays === 1) {
    score += 0.3;
    sources.push("overdue_days=1");
  }

  if (task.source === "carryover") {
    score += 0.2;
    sources.push("carryover");
  }

  if (task.status === "incomplete") {
    score += 0.1;
    sources.push("status=incomplete");
  }

  return {
    urgency_score: Math.min(1, Number(score.toFixed(2))),
    urgency_source: sources.length ? `rule:${sources.join(",")}` : "rule:no_urgency",
    urgency_confidence: 1,
    urgency_review_status: "unreviewed",
  };
}

Deno.serve(async (request) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

  if (!supabaseUrl || !serviceRoleKey) {
    return Response.json({ error: "Missing Supabase function secrets" }, { status: 500 });
  }

  const payload = await request.json().catch(() => ({}));
  const fromDate = typeof payload.from_date === "string" ? payload.from_date : toISODate(new Date());
  const toDate = addDaysISO(fromDate, 1);
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const { data: tasks, error } = await supabase
    .from("tasks")
    .select("*")
    .neq("status", "complete")
    .lte("due_date", fromDate)
    .order("due_date", { ascending: true });

  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }

  let created = 0;
  for (const task of (tasks || []) as Task[]) {
    const { data: existing } = await supabase
      .from("tasks")
      .select("id")
      .eq("parent_task_id", task.id)
      .eq("due_date", toDate)
      .maybeSingle();

    if (existing) {
      continue;
    }

    const urgency = scoreTaskUrgency(
      { due_date: toDate, status: "incomplete", source: "carryover" },
      toDate,
    );
    const { data: carried, error: insertError } = await supabase
      .from("tasks")
      .insert({
        user_id: task.user_id,
        title: task.title,
        notes: task.notes,
        due_date: toDate,
        status: "incomplete",
        source: "carryover",
        parent_task_id: task.id,
        ...urgency,
      })
      .select("id,title")
      .single();

    if (insertError || !carried) {
      continue;
    }

    await supabase.from("reminders").insert({
      user_id: task.user_id,
      task_id: carried.id,
      reminder_date: toDate,
      message: `Carried over from ${fromDate}: ${carried.title}`,
      acknowledged: false,
    });
    await supabase.from("audit_logs").insert({
      actor: "system",
      tool_name: "carry_over_incomplete_tasks",
      target_table: "tasks",
      target_id: carried.id,
      action: "task_carried_over",
      payload_json: { from_task_id: task.id, from_date: fromDate, to_date: toDate },
    });
    created += 1;
  }

  return Response.json({ from_date: fromDate, to_date: toDate, created });
});
