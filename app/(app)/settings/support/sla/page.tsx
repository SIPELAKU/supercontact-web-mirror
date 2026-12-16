"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import SlaPolicySettingsTab from "@/components/admin/ticket-settings/SlaPolicySettingsTab";

export default function SettingsSupportSlaPage() {
  const { nav } = useT();
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("SLA Policies")}
        breadcrumbs={[{ label: nav("Settings"), href: "/settings" }, { label: nav("Support"), href: "/settings/support" }, { label: nav("SLA Policies") }]}
      />
      <SlaPolicySettingsTab />
    </div>
  );
}
