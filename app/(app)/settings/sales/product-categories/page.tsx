"use client";

import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import ProductCategoriesTab from "@/components/admin/catalog-settings/ProductCategoriesTab";

export default function SettingsProductCategoriesPage() {
    const { t, nav } = useT();
    return (
        <div className="flex w-full flex-col gap-4">
            <SettingsPageHeader
                title={nav("Kategori Produk")}
                description={t.catalogSettings.categories.description}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    { label: nav("Sales"), href: "/settings" },
                    { label: nav("Kategori Produk") },
                ]}
            />
            <ProductCategoriesTab />
        </div>
    );
}
