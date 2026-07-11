import Link from "next/link";
import {
  acknowledgeReminder,
  createTask,
  cycleTaskStatus,
  deleteTask,
  runCarryOver,
  setTaskStatus,
} from "@/app/actions";
import { createClient } from "@/lib/supabase/server";
import {
  addDaysISO,
  formatDateLabel,
  statusLabel,
  taskStatuses,
  todayISO,
  type Reminder,
  type Task,
} from "@/lib/work-tracker";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function getDateParam(value: string | string[] | undefined) {
  const date = Array.isArray(value) ? value[0] : value;
  return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayISO();
}

async function loadDashboard(date: string) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return {
      tasks: [] as Task[],
      reminders: [] as Reminder[],
      error: "Supabase env vars are missing. Run Vercel env pull before using live data.",
    };
  }

  const supabase = await createClient();
  const [tasksResult, remindersResult] = await Promise.all([
    supabase
      .from("tasks")
      .select("*")
      .eq("due_date", date)
      .order("urgency_score", { ascending: false })
      .order("due_date", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("reminders")
      .select("*")
      .eq("reminder_date", date)
      .eq("acknowledged", false)
      .order("created_at", { ascending: true }),
  ]);

  return {
    tasks: (tasksResult.data || []) as Task[],
    reminders: (remindersResult.data || []) as Reminder[],
    error: tasksResult.error?.message || remindersResult.error?.message || null,
  };
}

export default async function Home({ searchParams }: PageProps) {
  const params = await searchParams;
  const date = getDateParam(params.date);
  const previousDate = addDaysISO(date, -1);
  const nextDate = addDaysISO(date, 1);
  const today = todayISO();
  const { tasks, reminders, error } = await loadDashboard(date);
  const completeCount = tasks.filter((task) => task.status === "complete").length;
  const openCount = tasks.length - completeCount;
  const carryoverCount = tasks.filter((task) => task.source === "carryover").length;
  const incompleteCount = tasks.filter((task) => task.status === "incomplete").length;
  const successMessage = Array.isArray(params.carryover) ? params.carryover[0] : params.carryover;
  const saved = params.saved;
  const actionError = Array.isArray(params.error) ? params.error[0] : params.error;

  return (
    <main className="min-h-screen bg-[#f7f5ef] text-[#25231d]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-[#d8d2c2] pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.12em] text-[#77705f]">Tracing Staff Work</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Daily task board</h1>
            <p className="mt-2 max-w-2xl text-sm text-[#66604f]">
              Create today&apos;s work, update each task, and carry unfinished items into the next day with a visible reminder.
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-2 text-sm">
            <Link className="nav-button" href={`/?date=${previousDate}`}>
              Previous
            </Link>
            <Link className="nav-button nav-button-strong" href={`/?date=${today}`}>
              Today
            </Link>
            <Link className="nav-button" href={`/?date=${nextDate}`}>
              Next
            </Link>
            <Link className="nav-button" href={`/manager?date=${date}`}>
              Manager
            </Link>
          </nav>
        </header>

        <section className="grid gap-3 sm:grid-cols-4">
          <Metric label="Date" value={formatDateLabel(date)} />
          <Metric label="Open" value={String(openCount)} />
          <Metric label="Complete" value={String(completeCount)} />
          <Metric label="Carry-over" value={String(carryoverCount)} />
        </section>

        {(actionError || error) && (
          <div className="border border-[#b94b45] bg-[#fff1ee] px-4 py-3 text-sm font-medium text-[#80312d]">
            {decodeURIComponent(actionError || error || "Could not load data.")}
          </div>
        )}
        {saved && (
          <div className="border border-[#9cb889] bg-[#f1f7ec] px-4 py-3 text-sm font-medium text-[#3f642f]">
            Task saved and persisted.
          </div>
        )}
        {successMessage !== undefined && (
          <div className="border border-[#9cb889] bg-[#f1f7ec] px-4 py-3 text-sm font-medium text-[#3f642f]">
            Carry-over created {successMessage} next-day task{successMessage === "1" ? "" : "s"}.
          </div>
        )}

        {reminders.length > 0 && (
          <section className="border border-[#c7903e] bg-[#fff4d8] p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h2 className="text-base font-semibold">Reminder banner</h2>
                <p className="mt-1 text-sm text-[#6e5629]">
                  {reminders.length} carried-over task{reminders.length === 1 ? "" : "s"} need attention today.
                </p>
              </div>
              <div className="flex flex-col gap-2">
                {reminders.map((reminder) => (
                  <form key={reminder.id} action={acknowledgeReminder} className="flex items-center gap-3">
                    <input type="hidden" name="id" value={reminder.id} />
                    <input type="hidden" name="view_date" value={date} />
                    <span className="text-sm">{reminder.message}</span>
                    <button className="small-button" type="submit">
                      Dismiss
                    </button>
                  </form>
                ))}
              </div>
            </div>
          </section>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold">Tasks for {formatDateLabel(date)}</h2>
                <p className="text-sm text-[#6d6655]">
                  {tasks.length === 0
                    ? "No tasks yet. Add one to start the day."
                    : `${tasks.length} total, ${incompleteCount} marked incomplete.`}
                </p>
              </div>
              <form action={runCarryOver}>
                <input type="hidden" name="from_date" value={date} />
                <button className="primary-button" type="submit">
                  Run Carry-Over
                </button>
              </form>
            </div>

            {tasks.length === 0 ? (
              <div className="border border-dashed border-[#cfc6b4] bg-[#fffdf8] p-8 text-center">
                <h3 className="text-lg font-semibold">No tasks yet</h3>
                <p className="mt-2 text-sm text-[#6d6655]">
                  Add the first task for this date. It will appear here immediately and stay after refresh.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {tasks.map((task) => (
                  <TaskRow key={task.id} task={task} viewDate={date} />
                ))}
              </div>
            )}
          </section>

          <aside className="space-y-4">
            <form action={createTask} className="border border-[#d8d2c2] bg-[#fffdf8] p-4">
              <h2 className="text-lg font-semibold">Add task</h2>
              <input type="hidden" name="view_date" value={date} />
              <label className="form-label">
                Title
                <input className="text-field" name="title" required placeholder="Send weekly report" />
              </label>
              <label className="form-label">
                Due date
                <input className="text-field" name="due_date" type="date" defaultValue={date} required />
              </label>
              <label className="form-label">
                Notes
                <textarea className="text-field min-h-24 resize-y" name="notes" placeholder="Optional context" />
              </label>
              <button className="primary-button w-full" type="submit">
                Add Task
              </button>
            </form>

            <section className="border border-[#d8d2c2] bg-[#fffdf8] p-4">
              <h2 className="text-lg font-semibold">End-of-day test</h2>
              <p className="mt-2 text-sm text-[#6d6655]">
                Mark at least one task incomplete, run carry-over, then the board jumps to tomorrow so you can see the reminder.
              </p>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-[#d8d2c2] bg-[#fffdf8] px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#77705f]">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function TaskRow({ task, viewDate }: { task: Task; viewDate: string }) {
  const isOverdue = task.due_date < todayISO() && task.status !== "complete";

  return (
    <article className="border border-[#d8d2c2] bg-[#fffdf8] p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="break-words text-lg font-semibold">{task.title}</h3>
            <span className={`status-pill status-${task.status}`}>{statusLabel(task.status)}</span>
            {task.source === "carryover" && <span className="tag-pill">Carry-over</span>}
            {isOverdue && <span className="tag-pill tag-danger">Overdue</span>}
          </div>
          {task.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-[#5f594b]">{task.notes}</p>}
          <p className="mt-3 text-xs font-medium uppercase tracking-[0.12em] text-[#807866]">
            Due {formatDateLabel(task.due_date)} - Urgency {Number(task.urgency_score || 0).toFixed(2)}
          </p>
        </div>
        <div className="flex flex-col gap-2 lg:w-56">
          <form action={cycleTaskStatus}>
            <input type="hidden" name="id" value={task.id} />
            <input type="hidden" name="status" value={task.status} />
            <input type="hidden" name="due_date" value={task.due_date} />
            <input type="hidden" name="source" value={task.source} />
            <input type="hidden" name="view_date" value={viewDate} />
            <button className="secondary-button w-full" type="submit">
              Cycle Status
            </button>
          </form>
          <div className="grid grid-cols-2 gap-2">
            {taskStatuses.map((status) => (
              <form action={setTaskStatus} key={status}>
                <input type="hidden" name="id" value={task.id} />
                <input type="hidden" name="status" value={status} />
                <input type="hidden" name="due_date" value={task.due_date} />
                <input type="hidden" name="source" value={task.source} />
                <input type="hidden" name="view_date" value={viewDate} />
                <button className="small-button w-full" type="submit" disabled={task.status === status}>
                  {statusLabel(status)}
                </button>
              </form>
            ))}
          </div>
          <form action={deleteTask}>
            <input type="hidden" name="id" value={task.id} />
            <input type="hidden" name="view_date" value={viewDate} />
            <button className="danger-button w-full" type="submit">
              Delete
            </button>
          </form>
        </div>
      </div>
    </article>
  );
}
