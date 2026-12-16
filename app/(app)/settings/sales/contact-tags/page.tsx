"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import ContactTagsTab from "@/components/admin/catalog-settings/ContactTagsTab";

export default function SettingsContactTagsPage() {
    const { t, nav } = useT();
    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={nav("Tag Kontak")}
                description={t.catalogSettings.tags.description}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    { label: nav("Sales"), href: "/settings" },
                    { label: nav("Tag Kontak") },
                ]}
            />
            <ContactTagsTab />
        </div>
    );
}
