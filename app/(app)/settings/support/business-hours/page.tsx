"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import BusinessHoursSettingsTab from "@/components/admin/ticket-settings/BusinessHoursSettingsTab";

export default function SettingsSupportBusinessHoursPage() {
  const { nav } = useT();
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("Business Hours")}
        breadcrumbs={[{ label: nav("Settings"), href: "/settings" }, { label: nav("Support"), href: "/settings/support" }, { label: nav("Business Hours") }]}
      />
      <BusinessHoursSettingsTab />
    </div>
  );
}
