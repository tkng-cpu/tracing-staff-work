export const taskStatuses = ["pending", "in_progress", "complete", "incomplete"] as const;

export type TaskStatus = (typeof taskStatuses)[number];

export type Task = {
  id: string;
  user_id: string | null;
  title: string;
  notes: string | null;
  due_date: string;
  status: TaskStatus;
  source: "manual" | "carryover";
  parent_task_id: string | null;
  urgency_score: number | null;
  urgency_source: string | null;
  urgency_confidence: number | null;
  urgency_review_status: string | null;
  created_at: string;
};

export type Reminder = {
  id: string;
  user_id: string | null;
  task_id: string | null;
  reminder_date: string;
  message: string | null;
  acknowledged: boolean;
  created_at: string;
};

export type AuditLog = {
  id: string;
  actor: string | null;
  tool_name: string | null;
  target_table: string | null;
  target_id: string | null;
  action: string | null;
  payload_json: Record<string, unknown> | null;
  created_at: string;
};

export function formatDateLabel(value: string) {
  return new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(parseLocalDate(value));
}

export function todayISO() {
  return toISODate(new Date());
}

export function addDaysISO(value: string, days: number) {
  const date = parseLocalDate(value);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function parseLocalDate(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function toISODate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function nextStatus(status: TaskStatus): TaskStatus {
  const index = taskStatuses.indexOf(status);
  return taskStatuses[(index + 1) % taskStatuses.length];
}

export function statusLabel(status: TaskStatus) {
  return status.replace("_", " ");
}

export function calculateUrgency(task: Pick<Task, "due_date" | "status" | "source" | "urgency_score">, asOfDate: string) {
  const due = parseLocalDate(task.due_date).getTime();
  const asOf = parseLocalDate(asOfDate).getTime();
  const overdueDays = Math.floor((asOf - due) / 86_400_000);
  let score = 0;
  const sources: string[] = [];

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
