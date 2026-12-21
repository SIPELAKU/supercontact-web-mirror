import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type ProductTourStepId = keyof Dictionary["tour"]["products"];

/**
 * What ProductTable has, for the pictures of its menus, in the same order. A
 * test compares it with ProductTable.
 */
export const PRODUCT_TABLE = {
  columns: ["image", "name", "sku", "type", "category", "unit", "price", "variants", "status"],
  sortable: ["name", "sku", "type", "price", "status"],
  rowActions: ["detail", "edit", "duplicate", "archive"],
} as const satisfies Record<string, readonly string[]>;

/** The guide of /sales/product, in the order it is shown. */
export const PRODUCT_TOUR: TourDefinition<ProductTourStepId> = {
  key: "sales.products",
  version: 1,
  steps: [
    { id: "welcome" },
    { id: "shortcuts", targets: ["product-shortcuts"] },
    { id: "add", targets: ["product-add"], placement: "bottom-start" },
    { id: "filters", targets: ["table-filters"], placement: "bottom-start" },
    { id: "search", targets: ["table-search", "table-sort"] },
    { id: "row", targets: ["table-row"], first: 1, placement: "bottom-start" },
    // Left out when no product on the page has variants: only those rows have an arrow to click.
    { id: "variants", targets: ["row-expand"], first: 1, placement: "right" },
    { id: "select", targets: ["row-select"], first: 2, placement: "right" },
    { id: "actions", targets: ["row-actions"], first: 1, placement: "left" },
    // Takes the place of the four steps above while there are no products.
    { id: "empty", targets: ["table-empty"], placement: "top" },
    { id: "view", targets: ["table-view"] },
  ],
};
