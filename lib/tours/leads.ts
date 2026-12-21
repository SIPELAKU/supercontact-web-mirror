import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type LeadTourStepId = keyof Dictionary["tour"]["leads"];

/**
 * What the leads table has, for the pictures of its menus, in the same order.
 * A test compares it with columns.tsx and data-table.tsx.
 */
export const LEADS_TABLE = {
  columns: ["name", "status", "source", "channel", "assignedTo", "lastContacted"],
  sortable: ["name", "status", "source", "channel", "assignedTo", "lastContacted"],
  rowActions: ["delete"],
} as const satisfies Record<string, readonly string[]>;

/**
 * The guide of /lead-management, in the order it is shown. Only for the table
 * view: the page switches to it before the guide starts (LeadManagementClient).
 */
export const LEADS_TOUR: TourDefinition<LeadTourStepId> = {
  key: "sales.leads",
  version: 1,
  steps: [
    { id: "welcome" },
    { id: "views", targets: ["lead-views"], placement: "bottom-start" },
    { id: "add", targets: ["lead-add"], placement: "bottom" },
    { id: "filters", targets: ["table-filters"], placement: "bottom-start" },
    { id: "search", targets: ["table-search", "table-sort"] },
    { id: "row", targets: ["table-row"], first: 1, placement: "bottom-start" },
    { id: "select", targets: ["row-select"], first: 2, placement: "right" },
    { id: "actions", targets: ["row-actions"], first: 1, placement: "left" },
    // Takes the place of the three steps above while there are no leads.
    { id: "empty", targets: ["table-empty"], placement: "top" },
    { id: "view", targets: ["table-view"] },
  ],
};
