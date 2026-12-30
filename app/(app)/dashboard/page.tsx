// A server component, static. The title, the breadcrumb and the page guide's
// button are drawn by DashboardClient, which has the guide.
import DashboardClient from "@/components/dashboard/DashboardClient";

export default function MainDashboard() {
  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      <DashboardClient />
    </div>
  );
}
