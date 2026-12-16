"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import SalesChannelsTab from "@/components/admin/catalog-settings/SalesChannelsTab";

export default function SettingsSalesChannelsPage() {
    const { t, nav } = useT();
    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={nav("Kanal Penjualan")}
                description={t.catalogSettings.channels.description}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    { label: nav("Sales"), href: "/settings" },
                    { label: nav("Kanal Penjualan") },
                ]}
            />
            <SalesChannelsTab />
        </div>
    );
}
