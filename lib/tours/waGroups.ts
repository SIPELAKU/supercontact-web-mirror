import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type WaGroupTourStepId = keyof Dictionary["tour"]["waGroups"];

/**
 * What GroupBroadcastingTable has, for the pictures, in the same order (the
 * keys of `t.waGroups.columns` and its row actions). A test compares it with
 * the table. The API sorts by every column.
 */
export const WA_GROUP_TABLE = {
  columns: ["name", "recipients", "created"],
  rowActions: ["duplicate", "edit", "delete"],
} as const satisfies Record<string, readonly string[]>;

/**
 * The guide of /whatsapp-marketing/group-broadcasting, in the order it is
 * shown. It is the same for everyone who can open the page (permission
 * `broadcast_groups`, which the menu and every group endpoint ask for). The
 * steps about the rows need a group; without any, `empty` takes their place.
 */
export const WA_GROUP_TOUR: TourDefinition<WaGroupTourStepId> = {
  key: "whatsapp-marketing.groups",
  // Raise it by 2: the number below it is the guide without groups.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "add", targets: ["group-add"], placement: "bottom-start" },
    { id: "search", targets: ["table-search", "table-sort"] },
    // Before the row: who the number counts, which is who a broadcast reaches.
    { id: "count", targets: ["group-count"], first: 1, placement: "bottom-start" },
    { id: "row", targets: ["table-row"], first: 1, placement: "bottom-start" },
    { id: "select", targets: ["row-select"], first: 2, placement: "right" },
    { id: "actions", targets: ["row-actions"], first: 1, placement: "left" },
    { id: "empty", targets: ["table-empty"], placement: "top" },
    { id: "view", targets: ["table-view"] },
  ],
};

/** The same guide while the list is empty: who finished it sees the full one once there are groups. */
export const WA_GROUP_EMPTY_TOUR: TourDefinition<WaGroupTourStepId> = {
  ...WA_GROUP_TOUR,
  version: WA_GROUP_TOUR.version - 1,
};
