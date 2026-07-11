"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  addDaysISO,
  calculateUrgency,
  nextStatus,
  taskStatuses,
  todayISO,
  type Task,
  type TaskStatus,
} from "@/lib/work-tracker";

function requireSupabaseEnv() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new Error("Supabase environment variables are missing. Pull .env.local from Vercel.");
  }
}

function cleanDate(value: FormDataEntryValue | null) {
  const date = String(value || "").trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayISO();
}

async function writeAudit(
  action: string,
  targetTable: string,
  targetId: string | null,
  payload: Record<string, unknown>,
  toolName = "dashboard",
) {
  const supabase = await createClient();
  await supabase.from("audit_logs").insert({
    actor: "demo_staff",
    tool_name: toolName,
    target_table: targetTable,
    target_id: targetId,
    action,
    payload_json: payload,
  });
}

export async function createTask(formData: FormData) {
  requireSupabaseEnv();
  const title = String(formData.get("title") || "").trim();
  const notes = String(formData.get("notes") || "").trim();
  const dueDate = cleanDate(formData.get("due_date"));
  const viewDate = cleanDate(formData.get("view_date"));

  if (!title) {
    redirect(`/?date=${viewDate}&error=${encodeURIComponent("Task title is required")}`);
  }

  const urgency = calculateUrgency(
    { due_date: dueDate, status: "pending", source: "manual", urgency_score: 0 },
    viewDate,
  );
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .insert({
      title,
      notes: notes || null,
      due_date: dueDate,
      status: "pending",
      source: "manual",
      ...urgency,
    })
    .select("id")
    .single();

  if (error) {
    redirect(`/?date=${viewDate}&error=${encodeURIComponent("Could not save task. Try again.")}`);
  }

  await writeAudit("task_created", "tasks", data.id, { title, due_date: dueDate });
  revalidatePath("/");
  redirect(`/?date=${viewDate}&saved=1`);
}

export async function cycleTaskStatus(formData: FormData) {
  requireSupabaseEnv();
  const id = String(formData.get("id") || "");
  const current = String(formData.get("status") || "pending") as TaskStatus;
  const viewDate = cleanDate(formData.get("view_date"));
  const next = taskStatuses.includes(current) ? nextStatus(current) : "pending";

  const supabase = await createClient();
  const urgency = calculateUrgency(
    {
      due_date: String(formData.get("due_date") || viewDate),
      status: next,
      source: String(formData.get("source") || "manual") as Task["source"],
      urgency_score: 0,
    },
    viewDate,
  );
  const { error } = await supabase
    .from("tasks")
    .update({ status: next, ...urgency })
    .eq("id", id);

  if (!error) {
    await writeAudit("status_changed", "tasks", id, { from: current, to: next });
  }

  revalidatePath("/");
}

export async function setTaskStatus(formData: FormData) {
  requireSupabaseEnv();
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "pending") as TaskStatus;
  const viewDate = cleanDate(formData.get("view_date"));

  if (!taskStatuses.includes(status)) {
    return;
  }

  const supabase = await createClient();
  const urgency = calculateUrgency(
    {
      due_date: String(formData.get("due_date") || viewDate),
      status,
      source: String(formData.get("source") || "manual") as Task["source"],
      urgency_score: 0,
    },
    viewDate,
  );
  const { error } = await supabase.from("tasks").update({ status, ...urgency }).eq("id", id);

  if (!error) {
    await writeAudit("status_set", "tasks", id, { to: status });
  }

  revalidatePath("/");
}

export async function deleteTask(formData: FormData) {
  requireSupabaseEnv();
  const id = String(formData.get("id") || "");
  const viewDate = cleanDate(formData.get("view_date"));
  const supabase = await createClient();

  await writeAudit("task_deleted", "tasks", id, { id });
  await supabase.from("reminders").delete().eq("task_id", id);
  await supabase.from("tasks").delete().eq("id", id);
  revalidatePath("/");
  redirect(`/?date=${viewDate}`);
}

export async function acknowledgeReminder(formData: FormData) {
  requireSupabaseEnv();
  const id = String(formData.get("id") || "");
  const viewDate = cleanDate(formData.get("view_date"));
  const supabase = await createClient();
  const { error } = await supabase.from("reminders").update({ acknowledged: true }).eq("id", id);

  if (!error) {
    await writeAudit("reminder_acknowledged", "reminders", id, { acknowledged: true }, "acknowledge_reminder");
  }

  revalidatePath("/");
  redirect(`/?date=${viewDate}`);
}

export async function runCarryOver(formData: FormData) {
  requireSupabaseEnv();
  const fromDate = cleanDate(formData.get("from_date"));
  const toDate = addDaysISO(fromDate, 1);
  const supabase = await createClient();

  const { data: sourceTasks, error } = await supabase
    .from("tasks")
    .select("*")
    .neq("status", "complete")
    .lte("due_date", fromDate)
    .order("due_date", { ascending: true });

  if (error) {
    redirect(`/?date=${fromDate}&error=${encodeURIComponent("Carry-over could not run.")}`);
  }

  let created = 0;
  for (const task of (sourceTasks || []) as Task[]) {
    const { data: existing } = await supabase
      .from("tasks")
      .select("id")
      .eq("parent_task_id", task.id)
      .eq("due_date", toDate)
      .maybeSingle();

    if (existing) {
      continue;
    }

    const urgency = calculateUrgency(
      { ...task, due_date: toDate, status: "incomplete", source: "carryover" },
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
    await writeAudit(
      "task_carried_over",
      "tasks",
      carried.id,
      { from_task_id: task.id, from_date: fromDate, to_date: toDate },
      "carry_over_incomplete_tasks",
    );
    created += 1;
  }

  revalidatePath("/");
  redirect(`/?date=${toDate}&carryover=${created}`);
}
