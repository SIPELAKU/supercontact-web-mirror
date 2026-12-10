// lib/constants/product-type.ts
// GET /products `product_type` values as the user reads them - the options of
// the product page's pinned "Tipe" filter chip and the form's type select.

import { PRODUCT_TYPE_LABELS, type ProductType } from "@/lib/store/product";

export const PRODUCT_TYPE_VALUES = Object.keys(PRODUCT_TYPE_LABELS) as ProductType[];

/** The type options with `labels` (t.products.types); English without it. */
export function productTypeOptions(
  labels: Record<ProductType, string> = PRODUCT_TYPE_LABELS,
): { value: ProductType; label: string }[] {
  return PRODUCT_TYPE_VALUES.map((value) => ({ value, label: labels[value] }));
}

/** A filter value back to the enum, or undefined when it is not one. */
export function readProductType(value: unknown): ProductType | undefined {
  return typeof value === "string" && (PRODUCT_TYPE_VALUES as string[]).includes(value)
    ? (value as ProductType)
    : undefined;
}
