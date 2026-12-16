"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import TicketFormsSettingsTab from "@/components/admin/ticket-settings/TicketFormsSettingsTab";

export default function SettingsSupportTicketFormsPage() {
  const { nav } = useT();
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("Ticket Forms")}
        breadcrumbs={[{ label: nav("Settings"), href: "/settings" }, { label: nav("Support"), href: "/settings/support" }, { label: nav("Ticket Forms") }]}
      />
      <TicketFormsSettingsTab />
    </div>
  );
}
