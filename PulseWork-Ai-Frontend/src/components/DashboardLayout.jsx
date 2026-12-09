import { NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, PlusCircle, LogOut, BriefcaseBusiness, Sparkles, ListTodo, Bell, Settings, ShieldAlert, ClipboardList, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Logo from "@/components/Logo";
import ProfilePhoto from "@/components/ProfilePhoto";
import { heading } from "@/theme";
import { apiRequest, clearSession, getSession } from "@/data/api";
import { connectSocket, disconnectSocket } from "@/data/socket";

const userLinks = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/tasks/view", label: "View Tasks", icon: ListTodo },
  { to: "/ai/planner", label: "AI Assistant", icon: Sparkles },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/settings", label: "Settings", icon: Settings },
];

const adminLinks = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/tasks", label: "Create Task", icon: PlusCircle },
  { to: "/tasks/view", label: "View Tasks", icon: ListTodo },
  { to: "/ai/planner", label: "AI Assistant", icon: Sparkles },
  { to: "/admin/employees", label: "Employees", icon: BriefcaseBusiness },
  { to: "/admin/audit-logs", label: "Audit Logs", icon: ShieldAlert },
  { to: "/admin/task-logs", label: "Task Logs", icon: ClipboardList },
  { to: "/settings", label: "Settings", icon: Settings },
];

// Highlight the page you are on
const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
    isActive ? "bg-mist text-ink" : "text-mist/60 hover:bg-mist/10 hover:text-mist"
  }`;

// Sidebar + top bar shared by dashboard pages
function DashboardLayout({ title, subtitle, children }) {
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [taskPopup, setTaskPopup] = useState(null);
  const session = getSession();
  const user = session?.user || {};
  const visibleLinks = session?.user?.role === "admin" ? adminLinks : userLinks;

  const seenTaskIdsRef = useRef(null);

  useEffect(() => {
    const socket = connectSocket();
    let timerId;
    const showPopup = (task, assignedBy = "ADMIN") => {
      setTaskPopup({
        id: task?.id,
        title: task?.title || "New Task",
        assignedBy,
      });
      if (timerId) clearTimeout(timerId);
      timerId = setTimeout(() => setTaskPopup(null), 12000);
    };

    const onTaskCreated = ({ task, assignedBy }) => {
      if (session?.user?.role === "admin") return;
      if (task?.id && seenTaskIdsRef.current) seenTaskIdsRef.current.add(task.id);
      showPopup(task, assignedBy || "ADMIN");
    };
    socket.on("task:created", onTaskCreated);

    let active = true;
    let pollId;
    if (session?.user?.role !== "admin") {
      const checkNewTasks = () => {
        apiRequest("/tasks?scope=mine")
          .then(({ tasks }) => {
            if (!active || !Array.isArray(tasks)) return;
            if (!seenTaskIdsRef.current) {
              seenTaskIdsRef.current = new Set(tasks.map((t) => t.id));
              return;
            }
            const newest = tasks.find((t) => t.id && !seenTaskIdsRef.current.has(t.id));
            for (const t of tasks) {
              if (t.id) seenTaskIdsRef.current.add(t.id);
            }
            if (newest) showPopup(newest, "ADMIN");
          })
          .catch(() => {});
      };
      checkNewTasks();
      pollId = setInterval(checkNewTasks, 4000);
    }

    return () => {
      active = false;
      socket.off("task:created", onTaskCreated);
      if (timerId) clearTimeout(timerId);
      if (pollId) clearInterval(pollId);
    };
  }, [session?.user?.role]);

  const logOut = async () => {
    setLogoutError("");
    setLoggingOut(true);
    try {
      await apiRequest("/auth/logout", { method: "POST" });
      clearSession();
      disconnectSocket();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(error.message);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="min-h-screen bg-ink text-mist lg:flex">
      <aside className="workspace-sidebar sticky top-0 z-20 hidden h-screen w-[258px] shrink-0 flex-col border-r p-5 lg:flex">
        <div className="px-2 pt-1"><Logo /></div>
        <p className="mb-3 mt-8 px-3 text-[10px] font-semibold uppercase tracking-[0.17em] text-mist/35">Workspace</p>
        <nav className="flex-1 space-y-1 overflow-y-auto pr-1" aria-label="Workspace navigation">
          {visibleLinks.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `${linkClass({ isActive })} workspace-link rounded-xl px-3.5 py-2.5`}>
              <Icon size={17} strokeWidth={1.8} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto shrink-0 border-t border-[#edf0eb] pt-4">
          <div className="mb-3 flex items-center gap-3">
            <ProfilePhoto />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-mist">{user.name || "Your account"}</p>
              <p className="truncate text-[10px] text-mist/45">{user.email || user.role || "Workspace member"}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logOut}
            disabled={loggingOut}
            aria-label="Log out"
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-500/20 disabled:opacity-60"
          >
            <LogOut size={15} /> {loggingOut ? "Logging out..." : "Log out"}
          </button>
        </div>
        {logoutError && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-2 text-xs text-red-700">{logoutError}</p>}
      </aside>

      <div className="min-w-0 flex-1">
        <header className="workspace-sidebar sticky top-0 z-10 flex items-center justify-between gap-4 border-b px-4 py-3.5 sm:px-7 lg:static lg:px-9">
          <div className="lg:hidden"><Logo /></div>
          <div className="hidden min-w-0 lg:block">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand/75">Your workspace</p>
            <h1 className={`mt-1 truncate text-lg font-semibold ${heading}`}>{title}</h1>
          </div>
          <div className="flex items-center gap-2">
            <nav className="flex gap-1 lg:hidden" aria-label="Workspace navigation">
              {visibleLinks.map(({ to, label, icon: Icon }) => (
                <NavLink key={to} to={to} aria-label={label} title={label}
                  className={({ isActive }) => `${linkClass({ isActive })} workspace-link grid h-10 w-10 place-items-center rounded-xl p-0`}>
                  <Icon size={17} />
                </NavLink>
              ))}
              <button type="button" aria-label="Log out" title="Log out" disabled={loggingOut} onClick={logOut}
                className="grid h-10 w-10 place-items-center rounded-xl text-mist/50 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-60">
                <LogOut size={17} />
              </button>
            </nav>
            <div className="hidden items-center gap-3 border-l border-[#e8ede7] pl-4 sm:flex lg:pl-5">
              <div className="hidden text-right md:block">
                <p className="text-xs font-semibold text-mist">{user.name || "Workspace member"}</p>
                <p className="text-[10px] capitalize text-mist/45">{user.role || "Member"}</p>
              </div>
              <ProfilePhoto />
            </div>
          </div>
        </header>

        {logoutError && <p role="alert" className="mx-4 mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700 sm:mx-7 lg:mx-9">{logoutError}</p>}

        <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8 lg:px-9 lg:py-9">
          <div className="mb-6 lg:hidden">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-brand/75">Your workspace</p>
            <h1 className={`mt-1 text-xl font-semibold ${heading}`}>{title}</h1>
            {subtitle && <p className="mt-1 text-sm text-mist/55">{subtitle}</p>}
          </div>
          {subtitle && <p className="mb-6 hidden text-sm text-mist/55 lg:block">{subtitle}</p>}
          {children}
        </main>
      </div>

      {taskPopup && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 w-80 rounded-2xl border border-brand/30 bg-ink p-4 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setTaskPopup(null);
                navigate("/tasks/view");
              }}
              className="flex-1 text-left"
            >
              <p className={`text-sm font-semibold ${heading}`}>New task assigned to you</p>
              <p className="mt-0.5 text-xs font-medium text-brand">by {taskPopup.assignedBy}</p>
              <p className="mt-1 truncate text-xs text-mist/70">{taskPopup.title}</p>
              <p className="mt-2 text-xs font-semibold text-mist underline">Click to view the details</p>
            </button>
            <button
              type="button"
              onClick={() => setTaskPopup(null)}
              aria-label="Dismiss task notification"
              className="rounded-lg p-1 text-mist/50 hover:bg-mist/10 hover:text-mist"
            >
              <X size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
export default DashboardLayout;
