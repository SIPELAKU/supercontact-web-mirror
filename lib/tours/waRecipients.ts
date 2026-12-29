import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type WaRecipientTourStepId = keyof Dictionary["tour"]["waRecipients"];

/**
 * What RecipientsTable has, for the pictures, in the same order (the keys of
 * `t.waRecipients.columns`, and the ids of its row actions). A test compares
 * it with RecipientsTable. Every column but Groups can be sorted
 * (WA_RECIPIENT_SORT_KEYS): `sortable` is what the Sort picture lists.
 */
export const WA_RECIPIENT_TABLE = {
  columns: ["phone", "name", "company", "position", "groups"],
  sortable: ["phone", "name", "company", "position"],
  rowActions: ["edit", "duplicate", "delete"],
  // Shown as an icon next to ⋮ (placement "quick"), not in the menu.
  quickActions: ["delete"],
} as const satisfies Record<string, readonly string[]>;

/**
 * The guide of /whatsapp-marketing/recipients, in the order it is shown. It
 * is the same for everyone who can open the list (permission `recipients`,
 * which the menu and every recipient endpoint ask for): its buttons have no
 * further gate. Without the permission the list fails to load and the guide
 * does not start. The page has no filters. The steps about the rows need
 * recipients; without any `empty` takes their place.
 */
export const WA_RECIPIENT_TOUR: TourDefinition<WaRecipientTourStepId> = {
  key: "whatsapp-marketing.recipients",
  // Raise it by 2: the number below it is the guide without recipients.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "add", targets: ["recipient-add"], placement: "bottom-start" },
    { id: "import", targets: ["recipient-import"], placement: "bottom-start" },
    { id: "history", targets: ["recipient-history"], placement: "bottom-start" },
    { id: "search", targets: ["table-search", "table-sort"] },
    { id: "row", targets: ["table-row"], first: 1, placement: "bottom-start" },
    { id: "select", targets: ["row-select"], first: 2, placement: "right" },
    // The delete icon and ⋮ of the first row: one quick action per row.
    { id: "actions", targets: ["row-quick", "row-actions"], first: 2, placement: "left" },
    { id: "empty", targets: ["table-empty"], placement: "top" },
    { id: "view", targets: ["table-view"] },
  ],
};

/** The same guide while the list is empty: who finished it sees the full one once there are recipients. */
export const WA_RECIPIENT_EMPTY_TOUR: TourDefinition<WaRecipientTourStepId> = {
  ...WA_RECIPIENT_TOUR,
  version: WA_RECIPIENT_TOUR.version - 1,
};
