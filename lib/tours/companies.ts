import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type CompanyTourStepId = keyof Dictionary["tour"]["companies"];

/**
 * The columns of CompanyTable, for the pictures, in the same order (the keys of
 * `t.companies.table`). A test compares them with the table. The guide runs on
 * Discover, which sorts by every column (Saved and Lists have no Confidence
 * sort); the API then looks only at the companies already stored.
 */
export const COMPANY_TABLE = {
  columns: ["name", "industry", "location", "employees", "status", "confidence", "source"],
  sortable: ["name", "industry", "location", "employees", "status", "confidence", "source"],
} as const satisfies Record<string, readonly string[]>;

/**
 * The guide of /data-intelligence/companies, in the order it is shown. It runs
 * on the Discover tab (the page opens there); the Saved and Lists tabs are
 * shown by pictures, each step highlighting its tab.
 *
 * Import, ticking and the row's Save to CRM are only there for the full
 * "companies" grant (companies:read cannot use them), so a read-only role
 * gets those steps left out. The steps about the rows need a company in the
 * list; without any, `empty` takes their place.
 */
export const COMPANY_TOUR: TourDefinition<CompanyTourStepId> = {
  key: "data-intelligence.companies",
  // Raise it by 2: the number below it is the guide without companies.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "filters", targets: ["company-filters"], placement: "right" },
    { id: "import", targets: ["company-import"] },
    { id: "saveList", targets: ["company-save-list"] },
    { id: "search", targets: ["table-search", "table-sort"] },
    // Under the tabs and buttons, the first row of a low laptop screen has no room for the card.
    { id: "row", targets: ["table-row"], first: 1, startWhenSmall: true, placement: "bottom-start" },
    { id: "confidence", targets: ["company-confidence"], first: 1, placement: "bottom-start" },
    { id: "select", targets: ["row-select"], first: 2, placement: "right" },
    { id: "actions", targets: ["row-actions"], first: 1, placement: "left" },
    { id: "empty", targets: ["table-empty"], placement: "top" },
    { id: "view", targets: ["table-view"] },
    { id: "saved", targets: ["company-tab-saved"], placement: "bottom-start" },
    { id: "lists", targets: ["company-tab-lists"], placement: "bottom-start" },
  ],
};

/** The same guide while Discover has no company: who finished it sees the full one once there are companies. */
export const COMPANY_EMPTY_TOUR: TourDefinition<CompanyTourStepId> = {
  ...COMPANY_TOUR,
  version: COMPANY_TOUR.version - 1,
};
