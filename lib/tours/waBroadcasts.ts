import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type WaBroadcastTourStepId = keyof Dictionary["tour"]["waBroadcasts"];

/**
 * What BroadcastingWATable has, for the pictures, in the same order (the keys
 * of `t.waBroadcasts.columns` and its row actions). A test compares it with the
 * table. The delivery numbers are the one column the API cannot sort by.
 */
export const WA_BROADCAST_TABLE = {
  columns: ["name", "status", "stats", "target", "created"],
  sortable: ["name", "status", "target", "created"],
  rowActions: ["view", "duplicate", "edit", "delete"],
} as const satisfies Record<string, readonly string[]>;

/**
 * The guide of /whatsapp-marketing/broadcasting-wa, in the order it is shown.
 * It is the same for everyone who can open the page (permission `broadcasts`,
 * which the menu and every broadcast endpoint ask for). The steps about the
 * rows need a broadcast; without any, `empty` takes their place.
 */
export const WA_BROADCAST_TOUR: TourDefinition<WaBroadcastTourStepId> = {
  key: "whatsapp-marketing.broadcasts",
  // Raise it by 2: the number below it is the guide without broadcasts.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "create", targets: ["broadcast-create"], placement: "bottom-start" },
    { id: "filters", targets: ["table-filters"], placement: "bottom-start" },
    { id: "search", targets: ["table-search", "table-sort"] },
    // Before the row: what the status and the numbers on it mean.
    { id: "status", targets: ["broadcast-status"], first: 1, placement: "bottom-start" },
    { id: "stats", targets: ["broadcast-stats"], first: 1, placement: "bottom-start" },
    { id: "row", targets: ["table-row"], first: 1, placement: "bottom-start" },
    { id: "select", targets: ["row-select"], first: 2, placement: "right" },
    { id: "actions", targets: ["row-actions"], first: 1, placement: "left" },
    { id: "empty", targets: ["table-empty"], placement: "top" },
    { id: "view", targets: ["table-view"] },
  ],
};

/** The same guide while the list is empty: who finished it sees the full one once there are broadcasts. */
export const WA_BROADCAST_EMPTY_TOUR: TourDefinition<WaBroadcastTourStepId> = {
  ...WA_BROADCAST_TOUR,
  version: WA_BROADCAST_TOUR.version - 1,
};
