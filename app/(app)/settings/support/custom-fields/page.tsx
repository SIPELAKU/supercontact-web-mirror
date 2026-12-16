"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import CustomFieldsSettingsTab from "@/components/admin/ticket-settings/CustomFieldsSettingsTab";

export default function SettingsSupportCustomFieldsPage() {
  const { nav } = useT();
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("Custom Fields")}
        breadcrumbs={[{ label: nav("Settings"), href: "/settings" }, { label: nav("Support"), href: "/settings/support" }, { label: nav("Custom Fields") }]}
      />
      <CustomFieldsSettingsTab />
    </div>
  );
}
