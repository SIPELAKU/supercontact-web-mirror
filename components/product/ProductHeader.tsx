"use client";

import Link from "next/link";
import { FolderTree, ListOrdered, Ruler } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import { AppButton } from "@/components/ui/app-button";
import { usePermission } from "@/lib/hooks/usePermission";
import { useT } from "@/lib/hooks/useT";

export default function ProductHeader({ titleAction }: { titleAction?: React.ReactNode }) {
  const { t } = useT();
  const text = t.products;
  const { can } = usePermission();
  // The managers are gated on `sales:config:manage` (Admin/Manager); a Staff
  // user sees the catalogue but not the shortcuts to configure it.
  const canManage = can("sales:config:manage");

  return (
    <PageHeader
      title={text.title}
      titleAction={titleAction}
      description={text.description}
      breadcrumbs={[{ label: text.breadcrumbSales }, { label: text.breadcrumbCatalog }]}
      actions={
        canManage ? (
          <div className="flex flex-wrap gap-2" data-tour="product-shortcuts">
            <Link href="/settings/sales/product-categories">
              <AppButton variantStyle="outline" startIcon={<FolderTree size={16} />}>
                {text.shortcuts.categories}
              </AppButton>
            </Link>
            <Link href="/settings/sales/units">
              <AppButton variantStyle="outline" startIcon={<Ruler size={16} />}>
                {text.shortcuts.units}
              </AppButton>
            </Link>
            {/* Phase 2: the path a manager actually walks - from the catalogue
                to the per-customer prices for the products in it. */}
            <Link href="/settings/sales/price-lists">
              <AppButton variantStyle="outline" startIcon={<ListOrdered size={16} />}>
                {text.shortcuts.priceLists}
              </AppButton>
            </Link>
          </div>
        ) : undefined
      }
    />
  );
}
