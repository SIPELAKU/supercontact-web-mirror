"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import PriceListsTab from "@/components/admin/catalog-settings/PriceListsTab";

export default function SettingsPriceListsPage() {
    const { t, nav } = useT();
    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={nav("Daftar Harga")}
                description={t.catalogSettings.priceLists.description}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    // There is no Sales index page; the crumb points at Settings
                    // like the Phase 1 catalogue screens do.
                    { label: nav("Sales"), href: "/settings" },
                    { label: nav("Daftar Harga") },
                ]}
            />
            <PriceListsTab />
        </div>
    );
}
