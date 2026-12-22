import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type QuotationTourStepId = keyof Dictionary["tour"]["quotations"];

/**
 * What QuotationTable has, for the pictures of its menus, in the same order. A
 * test compares it with QuotationTable.
 */
export const QUOTATION_TABLE = {
  columns: ["client", "number", "date", "status", "amount"],
  sortable: ["client", "number", "date", "status", "amount"],
  rowActions: [
    "view", "edit", "submit-approval", "approve", "reject-approval", "send",
    "revise", "accept", "reject", "download-pdf", "delete",
  ],
} as const satisfies Record<string, readonly string[]>;

/**
 * The guide of /sales/quotation, in the order it is shown. The rows have no
 * click of their own (the ⋮ menu opens a quotation), so there is no row step.
 * The steps about the rows need quotations; without any `empty` takes their
 * place.
 */
export const QUOTATION_TOUR: TourDefinition<QuotationTourStepId> = {
  key: "sales.quotations",
  // Raise it by 2: the number below it is the guide without quotations.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "add", targets: ["quotation-add"], placement: "bottom-start" },
    { id: "filters", targets: ["table-filters"], placement: "bottom-start" },
    { id: "search", targets: ["table-search", "table-sort"] },
    { id: "status", targets: ["quotation-status"], first: 1, placement: "bottom-start" },
    { id: "actions", targets: ["row-actions"], first: 1, placement: "left" },
    { id: "empty", targets: ["table-empty"], placement: "top" },
    { id: "view", targets: ["table-view"] },
  ],
};

/** The same guide while the list is empty: who finished it sees the full one once there are quotations. */
export const QUOTATION_EMPTY_TOUR: TourDefinition<QuotationTourStepId> = {
  ...QUOTATION_TOUR,
  version: QUOTATION_TOUR.version - 1,
};
