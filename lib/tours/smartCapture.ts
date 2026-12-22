import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type SmartCaptureTourStepId = keyof Dictionary["tour"]["smartCapture"];

/**
 * What LeadMagnetsTable has, for the pictures, in the same order (the keys of
 * `t.smartCapture.list.columns`). A test compares it with the table.
 */
export const CAPTURE_TABLE = {
  columns: ["name", "status", "views", "validLeads", "conversion"],
  // Every column: none turns sorting off, and the API sorts by all five.
  sortable: ["name", "status", "views", "validLeads", "conversion"],
  rowActions: ["duplicate", "delete"],
} as const satisfies Record<string, readonly string[]>;

/**
 * The guide of /smart-capture, in the order it is shown. It is the same for
 * everyone: the page has no permission gate. The steps about the rows need a
 * lead magnet in the open tab; without one `empty` takes their place.
 *
 * No View step: the table turns its view menu off (no column, density or full
 * screen options), so there is nothing to point at.
 */
export const SMART_CAPTURE_TOUR: TourDefinition<SmartCaptureTourStepId> = {
  key: "smart-capture",
  // Raise it by 2: the number below it is the guide without lead magnets.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "stats", targets: ["capture-stats"] },
    { id: "add", targets: ["capture-add"], placement: "bottom-start" },
    { id: "tabs", targets: ["capture-tabs"], placement: "bottom-start" },
    { id: "search", targets: ["table-search", "table-sort"] },
    { id: "row", targets: ["table-row"], first: 1, placement: "bottom-start" },
    { id: "status", targets: ["capture-status"], first: 1, placement: "bottom-start" },
    { id: "select", targets: ["row-select"], first: 2, placement: "right" },
    { id: "actions", targets: ["row-actions"], first: 1, placement: "left" },
    { id: "empty", targets: ["table-empty"], placement: "top" },
  ],
};

/** The same guide while the open tab is empty: who finished it sees the full one once there are lead magnets. */
export const SMART_CAPTURE_EMPTY_TOUR: TourDefinition<SmartCaptureTourStepId> = {
  ...SMART_CAPTURE_TOUR,
  version: SMART_CAPTURE_TOUR.version - 1,
};
