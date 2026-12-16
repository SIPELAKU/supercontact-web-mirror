"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import AccessDenied from "@/components/settings/AccessDenied";
import { useT } from "@/lib/hooks/useT";
import SalesAssistantTab from "@/components/admin/sales-settings/SalesAssistantTab";
import { usePermission } from "@/lib/hooks/usePermission";

export default function SettingsSalesAssistantPage() {
  const { can } = usePermission();
  const { t, nav } = useT();
  if (!can("omnichannel:setup")) return <AccessDenied />;

  return (
    <div className="w-full flex flex-col gap-4">
      <SettingsPageHeader
        title={nav("Asisten Penjualan")}
        description={t.salesAssistant.description}
        breadcrumbs={[
          { label: nav("Settings"), href: "/settings" },
          { label: nav("Sales") },
          { label: nav("Asisten Penjualan") },
        ]}
      />
      <SalesAssistantTab />
    </div>
  );
}
