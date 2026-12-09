import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { apiRequest } from "@/data/api";
import { connectSocket } from "@/data/socket";
import { card, heading } from "@/theme";

function ActivityLogs({ category = "audit" }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const isTaskLogs = category === "task";
  const title = isTaskLogs ? "Task Logs" : "Audit Logs";
  const subtitle = isTaskLogs
    ? "Track task creations, updates, status changes, and deletions."
    : "Track logins, logouts, registrations, and employee/user changes.";

  useEffect(() => {
    let active = true;
    apiRequest(`/activity?category=${category}`)
      .then((data) => {
        if (active) {
          setActivities(data.activities || []);
          setError("");
        }
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const socket = connectSocket();
    const onCreated = (activity) => {
      if (activity.category === category) {
        setActivities((current) => [activity, ...current.filter((item) => item._id !== activity._id)]);
      }
    };
    socket.on("activity:created", onCreated);

    return () => {
      active = false;
      socket.off("activity:created", onCreated);
    };
  }, [category]);

  return (
    <DashboardLayout title={title} subtitle={subtitle}>
      <section className={`${card} p-6`}>
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        {loading ? (
          <p className="py-10 text-center text-mist/50">Loading {title.toLowerCase()}...</p>
        ) : activities.length === 0 ? (
          <p className="py-10 text-center text-mist/50">No {title.toLowerCase()} recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-mist/10 text-xs uppercase text-mist/50">
                  <th className="py-3 pr-4">Time</th>
                  <th className="py-3 pr-4">Actor</th>
                  <th className="py-3 pr-4">Action</th>
                  <th className="py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mist/10">
                {activities.map((item) => (
                  <tr key={item._id || item.id}>
                    <td className="whitespace-nowrap py-3 pr-4 text-xs text-mist/60">
                      {item.createdAt ? new Date(item.createdAt).toLocaleString() : "-"}
                    </td>
                    <td className="py-3 pr-4">
                      <p className={`font-medium ${heading}`}>{item.user?.name || item.actorName}</p>
                      <p className="text-xs text-mist/50">{item.user?.email || item.actorEmail || ""}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full bg-mist/10 px-2.5 py-1 text-xs font-medium text-mist">
                        {item.action}
                      </span>
                    </td>
                    <td className="py-3 text-mist/80">{item.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </DashboardLayout>
  );
}

export default ActivityLogs;
