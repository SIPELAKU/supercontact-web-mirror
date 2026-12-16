"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import AutomationRulesSettingsTab from "@/components/admin/ticket-settings/AutomationRulesSettingsTab";

export default function SettingsSupportAutomationPage() {
  const { nav } = useT();
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("Automation")}
        breadcrumbs={[{ label: nav("Settings"), href: "/settings" }, { label: nav("Support"), href: "/settings/support" }, { label: nav("Automation") }]}
      />
      <AutomationRulesSettingsTab />
    </div>
  );
}
