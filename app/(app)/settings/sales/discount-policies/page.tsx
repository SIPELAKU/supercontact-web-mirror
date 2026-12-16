"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import DiscountPoliciesTab from "@/components/admin/catalog-settings/DiscountPoliciesTab";

export default function SettingsDiscountPoliciesPage() {
    const { t, nav } = useT();
    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={nav("Kebijakan Diskon")}
                description={t.catalogSettings.discountPolicies.description}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    // There is no Sales index page; the crumb points at Settings
                    // like the Phase 1, 2 and 3 screens do.
                    { label: nav("Sales"), href: "/settings" },
                    { label: nav("Kebijakan Diskon") },
                ]}
            />
            <DiscountPoliciesTab />
        </div>
    );
}
