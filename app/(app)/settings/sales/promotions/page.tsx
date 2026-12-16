"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import PromotionsTab from "@/components/admin/catalog-settings/PromotionsTab";

// COMMERCIAL Phase 5 (spec I6). The thirteenth Settings > Sales entry, on the
// discount-policies page shape.
export default function SettingsPromotionsPage() {
    const { t, nav } = useT();
    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={nav("Promosi")}
                description={t.catalogSettings.promotions.description}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    // There is no Sales index page; the crumb points at Settings
                    // like the Phase 1, 2, 3 and 4 screens do.
                    { label: nav("Sales"), href: "/settings" },
                    { label: nav("Promosi") },
                ]}
            />
            <PromotionsTab />
        </div>
    );
}
