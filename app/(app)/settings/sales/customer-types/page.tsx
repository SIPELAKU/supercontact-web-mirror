"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import CustomerTypesTab from "@/components/admin/catalog-settings/CustomerTypesTab";

export default function SettingsCustomerTypesPage() {
    const { t, nav } = useT();
    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={nav("Tipe Pelanggan")}
                description={t.catalogSettings.customerTypes.description}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    // There is no Sales index page; the crumb points at Settings
                    // like the Phase 1 and Phase 2 screens do.
                    { label: nav("Sales"), href: "/settings" },
                    { label: nav("Tipe Pelanggan") },
                ]}
            />
            <CustomerTypesTab />
        </div>
    );
}
