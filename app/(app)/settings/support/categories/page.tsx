"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import CategoriesSettingsTab from "@/components/admin/ticket-settings/CategoriesSettingsTab";

export default function SettingsSupportCategoriesPage() {
  const { nav } = useT();
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("Categories")}
        breadcrumbs={[{ label: nav("Settings"), href: "/settings" }, { label: nav("Support"), href: "/settings/support" }, { label: nav("Categories") }]}
      />
      <CategoriesSettingsTab />
    </div>
  );
}
