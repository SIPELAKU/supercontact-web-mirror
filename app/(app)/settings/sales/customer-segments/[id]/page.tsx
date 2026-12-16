"use client";

import { useParams } from "next/navigation";
import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import CustomerSegmentDetail from "@/components/admin/catalog-settings/CustomerSegmentDetail";

// No `settingsNav` entry is needed: `findActiveSettingsEntry` resolves an
// unlisted route by longest-prefix match against its listed parent, so this
// page inherits the parent's `sales:config:manage` guard - the price-list
// detail precedent.
export default function CustomerSegmentDetailPage() {
    const { t, nav } = useT();
    const text = t.catalogSettings.segments.detail;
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
                    { label: nav("Segmen Pelanggan"), href: "/settings/sales/customer-segments" },
                    { label: t.catalogSettings.common.details },
                ]}
                backHref="/settings/sales/customer-segments"
                backLabel={text.back}
            />
            <CustomerSegmentDetail segmentId={id} />
        </div>
    );
}
