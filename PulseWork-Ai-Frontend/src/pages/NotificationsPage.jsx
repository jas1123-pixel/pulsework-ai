import DashboardLayout from "@/components/DashboardLayout";
import NotificationCenter from "@/components/NotificationCenter";

function NotificationsPage() {
  return (
    <DashboardLayout title="Notifications" subtitle="Stay updated on task assignments and completions.">
      <div className="max-w-3xl">
        <NotificationCenter />
      </div>
    </DashboardLayout>
  );
}

export default NotificationsPage;
