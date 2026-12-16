"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import CustomerSegmentsTab from "@/components/admin/catalog-settings/CustomerSegmentsTab";

export default function SettingsCustomerSegmentsPage() {
    const { t, nav } = useT();
    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={nav("Segmen Pelanggan")}
                description={t.catalogSettings.segments.description}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    { label: nav("Sales"), href: "/settings" },
                    { label: nav("Segmen Pelanggan") },
                ]}
            />
            <CustomerSegmentsTab />
        </div>
    );
}
