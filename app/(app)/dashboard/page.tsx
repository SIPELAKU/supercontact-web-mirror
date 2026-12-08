// A server component, static: the title and breadcrumb switch language in
// the browser through <T>, without a reload.
import DashboardClient from "@/components/dashboard/DashboardClient";
import PageHeader from "@/components/ui/page-header";
import { T } from "@/components/i18n/T";

export default function MainDashboard() {
  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      <PageHeader
        title={<T k="dashboard.title" />}
        breadcrumbs={[{ label: <T k="dashboard.breadcrumbHome" /> }]}
      />
      <DashboardClient />
    </div>
  );
}