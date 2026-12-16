"use client";

import { Suspense } from "react";
import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import CustomFieldDefinitionsTab from "@/components/admin/catalog-settings/CustomFieldDefinitionsTab";

export default function SettingsSalesCustomFieldsPage() {
    const { t, nav } = useT();
    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={nav("Custom Fields")}
                description={t.catalogSettings.customFields.description}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    { label: nav("Sales"), href: "/settings" },
                    { label: nav("Custom Fields") },
                ]}
            />
            {/* useSearchParams (the ?entity= selector) needs a Suspense boundary. */}
            <Suspense fallback={<div className="py-10 text-center text-sm text-muted-foreground">{t.catalogSettings.customFields.loading}</div>}>
                <CustomFieldDefinitionsTab />
            </Suspense>
        </div>
    );
}
