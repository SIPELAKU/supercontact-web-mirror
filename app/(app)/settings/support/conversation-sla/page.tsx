"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import ConversationSlaSettingsTab from "@/components/admin/ticket-settings/ConversationSlaSettingsTab";

export default function SettingsSupportConversationSlaPage() {
  const { nav } = useT();
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("Conversation SLA")}
        breadcrumbs={[
          { label: nav("Settings"), href: "/settings" },
          { label: nav("Support"), href: "/settings/support" },
          { label: nav("Conversation SLA") },
        ]}
      />
      <ConversationSlaSettingsTab />
    </div>
  );
}
