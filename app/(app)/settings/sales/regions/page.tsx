"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import RegionsTab from "@/components/admin/catalog-settings/RegionsTab";

export default function SettingsRegionsPage() {
    const { t, nav } = useT();
    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={nav("Wilayah")}
                description={t.catalogSettings.regions.description}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    { label: nav("Sales"), href: "/settings" },
                    { label: nav("Wilayah") },
                ]}
            />
            <RegionsTab />
        </div>
    );
}
