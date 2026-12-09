import { useState } from "react";
import { Link } from "react-router-dom";
import { Calendar, Pencil, Trash2, Plus } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { getSession } from "@/data/api";
import { useTasks } from "@/data/useTasks";
import { btn, card, heading } from "@/theme";

const statuses = ["Pending", "In Progress", "Completed"];
const priorityStyle = {
  High: "bg-red-500/15 text-red-400",
  Medium: "bg-amber-500/15 text-amber-300",
  Low: "bg-teal-500/15 text-teal-300",
};

function TaskView() {
  const session = getSession();
  const isAdmin = session?.user?.role === "admin";
  const [scope, setScope] = useState(isAdmin ? "team" : "mine");
  const [filter, setFilter] = useState("All");
  const { tasks, loading, error, updateTaskStatus, deleteTask } = useTasks(scope);

  const scopes = isAdmin
    ? [
        { id: "mine", label: "My Tasks" },
        { id: "created", label: "Created By Me" },
        { id: "assigned", label: "Assigned To Me" },
        { id: "team", label: "All Team Tasks" },
      ]
    : [{ id: "mine", label: "My Tasks" }];

  const shown = tasks.filter((t) => filter === "All" || (t.status || (t.done ? "Completed" : "Pending")) === filter);

  return (
    <DashboardLayout title="View Tasks" subtitle="View and update status on your tasks.">
      <section className={`${card} p-6`}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <nav className="flex flex-wrap gap-2" aria-label="Task scope">
            {scopes.map((item) => (
              <button
                key={item.id}
                onClick={() => setScope(item.id)}
                className={`rounded-full px-3 py-1.5 text-xs transition ${scope === item.id ? "bg-mist text-ink" : "text-mist/60 hover:bg-mist/10"}`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex flex-wrap items-center gap-2">
            {["All", ...statuses].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1.5 text-xs transition ${filter === f ? "bg-mist text-ink" : "text-mist/60 hover:bg-mist/10"}`}
              >
                {f}
              </button>
            ))}
            {isAdmin && (
              <Link to="/tasks" className={`${btn.base} ${btn.primary} !px-4 !py-1.5`}>
                <Plus size={16} /> New Task
              </Link>
            )}
          </div>
        </div>

        {error && <p role="alert" className="mb-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        {loading ? (
          <p className="py-12 text-center text-mist/50">Loading tasks...</p>
        ) : shown.length === 0 ? (
          <div className="py-12 text-center text-mist/50">
            <p>No tasks found in this view.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {shown.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-mist/10 bg-ink-deep/60 p-4">
                <div className="min-w-0 flex-1">
                  <p className={`truncate font-medium ${t.status === "Completed" || t.done ? "text-mist/40 line-through" : heading}`}>
                    {t.title}
                  </p>
                  <p className="mt-1 truncate text-xs text-mist/55">{t.description}</p>
                  <p className="mt-1 text-xs text-mist/45">Assigned to {t.assignedTo?.name || "Unassigned"}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs ${priorityStyle[t.priority] || priorityStyle.Medium}`}>{t.priority}</span>
                <span className="flex items-center gap-1 text-xs text-mist/60">
                  <Calendar size={14} /> {t.dueDate}
                </span>
                <select
                  aria-label={`Status for ${t.title}`}
                  value={t.status || (t.done ? "Completed" : "Pending")}
                  onChange={(event) => updateTaskStatus(t.id, event.target.value)}
                  className="rounded-lg border border-mist/10 bg-ink px-2 py-2 text-xs"
                >
                  {statuses.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
                {isAdmin && (
                  <div className="flex items-center gap-2">
                    <Link to={`/tasks/${t.id}/edit`} aria-label={`Edit ${t.title}`} className="text-mist/40 hover:text-mist">
                      <Pencil size={16} />
                    </Link>
                    <button onClick={() => deleteTask(t.id)} aria-label={`Delete ${t.title}`} className="text-mist/40 hover:text-red-400">
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </DashboardLayout>
  );
}

export default TaskView;
