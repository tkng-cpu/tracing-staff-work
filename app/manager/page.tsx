import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { addDaysISO, formatDateLabel, statusLabel, todayISO, type Task } from "@/lib/work-tracker";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function getDateParam(value: string | string[] | undefined) {
  const date = Array.isArray(value) ? value[0] : value;
  return date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : todayISO();
}

async function loadTasks(date: string) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return {
      tasks: [] as Task[],
      error: "Supabase env vars are missing. Run Vercel env pull before using live data.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .eq("due_date", date)
    .order("urgency_score", { ascending: false })
    .order("created_at", { ascending: true });

  return { tasks: (data || []) as Task[], error: error?.message || null };
}

export default async function ManagerPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const date = getDateParam(params.date);
  const { tasks, error } = await loadTasks(date);
  const previousDate = addDaysISO(date, -1);
  const nextDate = addDaysISO(date, 1);
  const counts = {
    pending: tasks.filter((task) => task.status === "pending").length,
    in_progress: tasks.filter((task) => task.status === "in_progress").length,
    complete: tasks.filter((task) => task.status === "complete").length,
    incomplete: tasks.filter((task) => task.status === "incomplete").length,
  };

  return (
    <main className="min-h-screen bg-[#f7f5ef] text-[#25231d]">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-[#d8d2c2] pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.12em] text-[#77705f]">Manager View</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">Status for {formatDateLabel(date)}</h1>
            <p className="mt-2 max-w-2xl text-sm text-[#66604f]">
              Read-only view of all staff tasks for the selected day, sorted by urgency.
            </p>
          </div>
          <nav className="flex flex-wrap items-center gap-2 text-sm">
            <Link className="nav-button" href={`/manager?date=${previousDate}`}>
              Previous
            </Link>
            <Link className="nav-button nav-button-strong" href={`/manager?date=${todayISO()}`}>
              Today
            </Link>
            <Link className="nav-button" href={`/manager?date=${nextDate}`}>
              Next
            </Link>
            <Link className="nav-button" href={`/?date=${date}`}>
              Staff Board
            </Link>
          </nav>
        </header>

        <section className="grid gap-3 sm:grid-cols-4">
          <Metric label="Pending" value={String(counts.pending)} />
          <Metric label="In progress" value={String(counts.in_progress)} />
          <Metric label="Complete" value={String(counts.complete)} />
          <Metric label="Incomplete" value={String(counts.incomplete)} />
        </section>

        {error && (
          <div className="border border-[#b94b45] bg-[#fff1ee] px-4 py-3 text-sm font-medium text-[#80312d]">
            {error}
          </div>
        )}

        <section className="border border-[#d8d2c2] bg-[#fffdf8]">
          <div className="grid grid-cols-[minmax(0,1fr)_130px_120px_110px] gap-3 border-b border-[#d8d2c2] px-4 py-3 text-xs font-bold uppercase tracking-[0.12em] text-[#77705f] max-md:hidden">
            <span>Task</span>
            <span>Status</span>
            <span>Source</span>
            <span>Urgency</span>
          </div>
          {tasks.length === 0 ? (
            <div className="p-8 text-center">
              <h2 className="text-lg font-semibold">No tasks for this date</h2>
              <p className="mt-2 text-sm text-[#6d6655]">The staff board will populate this manager list as tasks are added.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#e3dccd]">
              {tasks.map((task) => (
                <article
                  key={task.id}
                  className="grid gap-3 px-4 py-4 md:grid-cols-[minmax(0,1fr)_130px_120px_110px] md:items-center"
                >
                  <div className="min-w-0">
                    <h2 className="break-words font-semibold">{task.title}</h2>
                    {task.notes && <p className="mt-1 text-sm text-[#6d6655]">{task.notes}</p>}
                  </div>
                  <span className={`status-pill status-${task.status}`}>{statusLabel(task.status)}</span>
                  <span className="tag-pill w-fit">{task.source}</span>
                  <span className="text-sm font-bold">{Number(task.urgency_score || 0).toFixed(2)}</span>
                </article>
              ))}
            </div>
          )}
        </section>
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
