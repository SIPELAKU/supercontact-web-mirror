"use client";

import { useParams } from "next/navigation";
import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import PriceListDetail from "@/components/admin/catalog-settings/PriceListDetail";

// No `settingsNav` entry is needed: `findActiveSettingsEntry` resolves an
// unlisted route by longest-prefix match against its listed parent, so this
// page inherits the parent's `sales:config:manage` guard - the
// /settings/organization/[id] precedent.
export default function PriceListDetailPage() {
    const { t, nav } = useT();
    const text = t.catalogSettings.priceLists.detail;
    const params = useParams();
    const id = params?.id as string;

    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={text.title}
                description={text.description}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    { label: nav("Sales"), href: "/settings" },
                    // Resolved back to wherever the list was left (SettingsBreadcrumb).
                    { label: nav("Daftar Harga"), href: "/settings/sales/price-lists" },
                    { label: t.catalogSettings.common.details },
                ]}
                backHref="/settings/sales/price-lists"
                backLabel={text.back}
            />
            <PriceListDetail priceListId={id} />
        </div>
    );
}
