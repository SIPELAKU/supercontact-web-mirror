"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import RoutingQueuesSettingsTab from "@/components/admin/ticket-settings/RoutingQueuesSettingsTab";

export default function SettingsSupportRoutingPage() {
  const { t, nav } = useT();
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("Routing")}
        description={t.ticketSettings.routing.description}
        breadcrumbs={[
          { label: nav("Settings"), href: "/settings" },
          { label: nav("Support"), href: "/settings/support" },
          { label: nav("Routing") },
        ]}
      />
      <RoutingQueuesSettingsTab />
    </div>
  );
}
