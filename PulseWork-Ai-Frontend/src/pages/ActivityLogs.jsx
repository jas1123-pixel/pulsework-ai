import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { apiRequest } from "@/data/api";
import { card, heading } from "@/theme";

const tabs = [
  { id: "auth", label: "Login / Logout Logs" },
  { id: "task", label: "Task Logs" },
];

function ActivityLogs({ defaultCategory = "auth" }) {
  const [activeTab, setActiveTab] = useState(defaultCategory);
  const [activities, setActivities] = useState([]);
  const [loadedTab, setLoadedTab] = useState("");
  const [error, setError] = useState("");

  const loading = loadedTab !== activeTab;
  const isTaskLogs = activeTab === "task";
  const title = isTaskLogs ? "Task Logs" : "Audit Logs";
  const subtitle = isTaskLogs
    ? "Track task creations, updates, status changes, and deletions with timestamps."
    : "Track who logged in or logged out with timestamp, device, and location.";

  useEffect(() => {
    let active = true;
    apiRequest(`/activity?category=${activeTab}`)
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
        if (active) setLoadedTab(activeTab);
      });
    return () => { active = false; };
  }, [activeTab]);

  return (
    <DashboardLayout title={title} subtitle={subtitle}>
      <section className={`${card} p-6`}>
        <div className="mb-5 flex flex-wrap gap-2 border-b border-mist/10 pb-4" role="tablist" aria-label="Log categories">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                activeTab === tab.id ? "bg-mist text-ink" : "bg-mist/5 text-mist/65 hover:bg-mist/10 hover:text-mist"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {error && <p role="alert" className="mb-4 rounded-xl bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
        {loading ? (
          <p className="py-10 text-center text-mist/50">Loading {isTaskLogs ? "task logs" : "login / logout logs"}...</p>
        ) : activities.length === 0 ? (
          <p className="py-10 text-center text-mist/50">No {isTaskLogs ? "task logs" : "login / logout logs"} recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-mist/10 text-xs uppercase text-mist/50">
                  <th className="py-3 pr-4">Timestamp</th>
                  <th className="py-3 pr-4">User</th>
                  <th className="py-3 pr-4">Action</th>
                  {!isTaskLogs && <th className="py-3 pr-4">Device</th>}
                  {!isTaskLogs && <th className="py-3 pr-4">Location (Optional)</th>}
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
                    {!isTaskLogs && (
                      <td className="whitespace-nowrap py-3 pr-4 text-xs text-mist/75">
                        {item.device || "Unknown device"}
                      </td>
                    )}
                    {!isTaskLogs && (
                      <td className="whitespace-nowrap py-3 pr-4 text-xs text-mist/60">
                        {item.location || "—"}
                      </td>
                    )}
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
