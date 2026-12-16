"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import CannedRepliesSettingsTab from "@/components/admin/ticket-settings/CannedRepliesSettingsTab";

export default function SettingsSupportCannedRepliesPage() {
  const { nav } = useT();
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("Canned Replies")}
        breadcrumbs={[
          { label: nav("Settings"), href: "/settings" },
          { label: nav("Support"), href: "/settings/support" },
          { label: nav("Canned Replies") },
        ]}
      />
      <CannedRepliesSettingsTab />
    </div>
  );
}
