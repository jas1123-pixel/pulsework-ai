import DashboardLayout from "@/components/DashboardLayout";
import ProfilePhoto from "@/components/ProfilePhoto";
import { getSession } from "@/data/api";
import { card, heading } from "@/theme";

function Settings() {
  const session = getSession();
  const user = session?.user || {};

  return (
    <DashboardLayout title="Settings" subtitle="Manage your profile and account details.">
      <section className={`${card} max-w-2xl p-6`}>
        <h2 className={`text-lg font-semibold ${heading}`}>Account Profile</h2>
        <div className="mt-5 flex flex-wrap items-center gap-5">
          <ProfilePhoto />
          <div className="space-y-1">
            <p className={`text-base font-semibold ${heading}`}>{user.name || "Workspace Member"}</p>
            <p className="text-sm text-mist/60">{user.email || "No email available"}</p>
            <p className="inline-block rounded-full bg-mist/10 px-3 py-0.5 text-xs capitalize text-mist/75">
              Role: {user.role === "admin" ? "Admin" : "Employee"}
            </p>
          </div>
        </div>
        <p className="mt-4 text-xs text-mist/50">Click your avatar above to update your profile photo.</p>
      </section>
    </DashboardLayout>
  );
}

export default Settings;
