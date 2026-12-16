"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import UnitsTab from "@/components/admin/catalog-settings/UnitsTab";

export default function SettingsUnitsPage() {
    const { t, nav } = useT();
    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={nav("Satuan")}
                description={t.catalogSettings.units.description}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    { label: nav("Sales"), href: "/settings" },
                    { label: nav("Satuan") },
                ]}
            />
            <UnitsTab />
        </div>
    );
}
