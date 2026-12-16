"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import QuotationTemplatesTab from "@/components/admin/quotation-templates/QuotationTemplatesTab";

export default function SettingsQuotationTemplatesPage() {
    const { t, nav } = useT();
    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={nav("Template Quotation")}
                description={t.catalogSettings.quotationTemplates.description}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    { label: nav("Sales"), href: "/settings" },
                    { label: nav("Template Quotation") },
                ]}
            />
            <QuotationTemplatesTab />
        </div>
    );
}
