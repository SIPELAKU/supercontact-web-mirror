"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import SignatureSettingsTab from "@/components/admin/ticket-settings/SignatureSettingsTab";

export default function SettingsSupportSignaturePage() {
  const { nav } = useT();
  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("My Signature")}
        breadcrumbs={[{ label: nav("Settings"), href: "/settings" }, { label: nav("Support"), href: "/settings/support" }, { label: nav("My Signature") }]}
      />
      <SignatureSettingsTab />
    </div>
  );
}
