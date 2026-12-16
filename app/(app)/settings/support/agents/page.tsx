"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import AgentAdminClient from "@/components/admin/agent-admin/AgentAdminClient";

export default function SettingsSupportAgentsPage() {
  const { t, nav } = useT();
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("Agents")}
        description={t.ticketSettings.agents.description}
        breadcrumbs={[
          { label: nav("Settings"), href: "/settings" },
          { label: nav("Support"), href: "/settings/support" },
          { label: nav("Agents") },
        ]}
      />
      <AgentAdminClient />
    </div>
  );
}
