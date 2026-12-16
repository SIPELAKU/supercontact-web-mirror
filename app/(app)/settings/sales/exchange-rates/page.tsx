"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import ExchangeRatesTab from "@/components/admin/catalog-settings/ExchangeRatesTab";

// COMMERCIAL Phase 5 (spec I7). The fourteenth Settings > Sales entry.
export default function SettingsExchangeRatesPage() {
    const { t, nav } = useT();
    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={nav("Kurs Mata Uang")}
                description={t.catalogSettings.exchangeRates.description}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    { label: nav("Sales"), href: "/settings" },
                    { label: nav("Kurs Mata Uang") },
                ]}
            />
            <ExchangeRatesTab />
        </div>
    );
}
