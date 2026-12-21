"use client";

import { Archive, ChevronUp, Copy, Layers, Package, Pencil } from "lucide-react";
import { productTypeOptions } from "@/lib/constants/product-type";
import { formatMoney } from "@/lib/helper/currency";
import { useT } from "@/lib/hooks/useT";
import { PRODUCT_TABLE, type ProductTourStepId } from "@/lib/tours/products";
import { formatText } from "@/lib/utils/language";
import { FormButtons, FormPanel, Panel } from "./parts";
import {
  BulkPreview,
  DropdownPreview,
  ExportPreview,
  FilterPreview,
  MenuPreview,
  SortPreview,
  ViewPreview,
} from "./TablePreviews";

const SELECTED = 2;
const EXPORTED = 25;

const AddForm = () => {
  const { t } = useT();
  const text = t.products.form;
  return (
    <FormPanel
      title={text.addTitle}
      fields={[
        { label: text.name, value: text.namePlaceholder },
        { label: text.price, value: text.pricePlaceholder },
        { label: text.sku, value: text.skuPlaceholder },
        { label: text.type, value: t.products.types.goods, filled: true, dropdown: true },
        { label: text.category, value: text.noCategory, dropdown: true },
        { label: text.unit, value: text.noUnit, dropdown: true },
        { label: text.cost, value: text.costPlaceholder },
      ]}
    />
  );
};

/** A product without variants: its row opens the form (one with variants opens its page). */
const SIMPLE_PRODUCT = { price: 125000, sku: "TK-001", unit: "Pcs" };

/** What a click on a row opens: the same form, filled in, with Status and a way to the product page. */
const UpdateForm = () => {
  const { t } = useT();
  const text = t.products.form;
  const { price, sku, unit } = SIMPLE_PRODUCT;

  return (
    <FormPanel
      title={text.editTitle}
      fields={[
        { label: text.name, value: t.tour.sampleSimpleProduct, filled: true },
        { label: text.price, value: price.toLocaleString("id-ID"), filled: true },
        { label: text.sku, value: sku, filled: true },
        { label: text.type, value: t.products.types.goods, filled: true, dropdown: true },
        { label: text.unit, value: unit, filled: true, dropdown: true },
        { label: text.status, value: t.products.statuses.active, filled: true, dropdown: true },
      ]}
    >
      <div className="mt-2.5 flex items-center gap-3">
        <span className="min-w-0 flex-1 truncate text-[10.5px] font-medium text-[#5479EE]">{text.openDetail}</span>
        <FormButtons labels={[text.update]} />
      </div>
    </FormPanel>
  );
};

const Filters = () => {
  const { t } = useT();
  const { filters, statuses, types } = t.products;
  return (
    <>
      <FilterPreview
        groups={[
          {
            label: filters.status,
            mark: "radio",
            options: [filters.statusDefault, statuses.active, statuses.archived, filters.statusAll],
            on: true,
          },
          { label: filters.category, mark: "radio", options: [filters.categoryAll], on: true },
          { label: filters.showVariants, mark: "checkbox", options: [t.table.yes] },
        ]}
      />
      <DropdownPreview
        options={[
          formatText(t.table.anyValue, { label: filters.type.toLowerCase() }),
          ...productTypeOptions(types).map((type) => type.label),
        ]}
      />
    </>
  );
};

const Sort = () => {
  const { columns } = useT().t.products;
  return <SortPreview columns={PRODUCT_TABLE.sortable.map((id) => columns[id])} />;
};

const VARIANTS = [
  { size: "S", price: 75000 },
  { size: "M", price: 75000 },
  { size: "L", price: 80000 },
];

/** A product with its variants listed under it. */
const Variants = () => {
  const { t } = useT();
  const text = t.products;
  const name = t.tour.sampleProduct;

  return (
    <Panel className="flex-1 py-0">
      <div className="flex items-center gap-2 bg-gray-100 px-2.5 py-2.5">
        <ChevronUp size={13} className="shrink-0" />
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-white text-gray-400">
          <Package size={12} />
        </span>
        <span className="truncate font-medium">{name}</span>
        <span className="ml-auto flex shrink-0 items-center gap-1 rounded-full border border-sky-500 px-1.5 text-[10px] text-sky-600">
          <Layers size={10} />
          {formatText(text.variantCount, { count: VARIANTS.length })}
        </span>
      </div>
      <div className="px-3 py-2.5">
        <div className="text-[10px] leading-[14px] text-gray-500">{formatText(text.variantPanel.heading, { name })}</div>
        {VARIANTS.map(({ size, price }) => (
          <div key={size} className="flex items-center gap-2.5 border-b border-gray-100 py-1.5 last:border-0">
            <span className="w-7 shrink-0 font-mono text-[10px] text-gray-500">TS-{size}</span>
            <span className="truncate">
              {name} {size}
            </span>
            <span className="ml-auto shrink-0 font-medium">{formatMoney(price)}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
};

const Bulk = () => {
  const { bulk } = useT().t.products;
  return (
    <BulkPreview
      count={SELECTED}
      actions={[
        { label: formatText(bulk.duplicate, { count: SELECTED }) },
        { label: formatText(bulk.archive, { count: SELECTED }), danger: true },
      ]}
    />
  );
};

const ROW_ACTION_ICONS = { detail: Layers, edit: Pencil, duplicate: Copy, archive: Archive };

const RowMenu = () => {
  const { rowActions } = useT().t.products;
  return (
    <MenuPreview
      items={PRODUCT_TABLE.rowActions.map((id) => ({
        label: rowActions[id],
        icon: ROW_ACTION_ICONS[id],
        danger: id === "archive",
      }))}
    />
  );
};

const ExportAndView = () => {
  const { t } = useT();
  const columns = PRODUCT_TABLE.columns.map((id) => t.products.columns[id]);
  return (
    <>
      <ExportPreview columns={columns} count={EXPORTED} />
      <ViewPreview columns={columns} />
    </>
  );
};

/** What the highlighted buttons of /sales/product open, by step. */
export const PRODUCT_PREVIEWS: Partial<Record<ProductTourStepId, React.ComponentType>> = {
  add: AddForm,
  filters: Filters,
  search: Sort,
  row: UpdateForm,
  variants: Variants,
  select: Bulk,
  actions: RowMenu,
  view: ExportAndView,
};
