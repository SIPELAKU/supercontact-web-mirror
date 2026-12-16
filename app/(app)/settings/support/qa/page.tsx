"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import QaScorecardsSettingsTab from "@/components/admin/ticket-settings/QaScorecardsSettingsTab";

export default function SettingsSupportQaPage() {
  const { nav } = useT();
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("QA Scorecards")}
        breadcrumbs={[{ label: nav("Settings"), href: "/settings" }, { label: nav("Support"), href: "/settings/support" }, { label: nav("QA Scorecards") }]}
      />
      <QaScorecardsSettingsTab />
    </div>
  );
}
