import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type QuotationApprovalTourStepId = keyof Dictionary["tour"]["quotationApprovals"];

/**
 * What the table of QuotationApprovalsClient has, for the pictures, in the
 * same order (the keys of `t.quotations.approvals.columns`). A test compares
 * it with the page.
 */
export const APPROVAL_TABLE = {
  columns: [
    "quotation", "customer", "value", "requester", "requestedAt",
    "trigger", "worstDiscount", "lowestMargin", "status",
  ],
  sortable: ["quotation", "value", "requestedAt", "worstDiscount", "lowestMargin"],
  rowActions: ["approve", "reject"],
} as const satisfies Record<string, readonly string[]>;

/**
 * The guide of /sales/quotation/approvals, in the order it is shown. Only
 * holders of `quotations:approve` see the page, so it is the same for all of
 * them. The steps about the rows need a request; without any, `empty` takes
 * their place.
 */
export const QUOTATION_APPROVAL_TOUR: TourDefinition<QuotationApprovalTourStepId> = {
  key: "sales.quotation-approvals",
  // Raise it by 2: the number below it is the guide without requests.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "filters", targets: ["table-filters"], placement: "bottom-start" },
    { id: "search", targets: ["table-search", "table-sort"] },
    // The whole first row: what the request is about, and why it is here.
    { id: "check", targets: ["table-row"], first: 1 },
    { id: "status", targets: ["approval-status"], first: 1, placement: "bottom-start" },
    // Only a waiting request has the ⋮ menu.
    { id: "actions", targets: ["row-actions"], first: 1, placement: "left" },
    { id: "empty", targets: ["table-empty"], placement: "top" },
    { id: "view", targets: ["table-view"] },
  ],
};

/** The same guide while the queue is empty: who finished it sees the full one once a request comes in. */
export const QUOTATION_APPROVAL_EMPTY_TOUR: TourDefinition<QuotationApprovalTourStepId> = {
  ...QUOTATION_APPROVAL_TOUR,
  version: QUOTATION_APPROVAL_TOUR.version - 1,
};
