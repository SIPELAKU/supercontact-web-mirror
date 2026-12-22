import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type ContactTourStepId = keyof Dictionary["tour"]["contacts"];

/**
 * What ContactTable has, for the pictures, in the same order (the keys of
 * `t.contacts.columns`, and the ids of its ⋮ menu). A test compares it with
 * columns.tsx and ContactTable.
 */
export const CONTACT_TABLE = {
  columns: ["name", "email", "phone", "position", "company", "address", "customerType", "region", "tags", "source"],
  // Type, region, tags and source turn sorting off: the API cannot sort by them.
  sortable: ["name", "email", "phone", "position", "company", "address"],
  rowActions: ["edit", "duplicate", "delete"],
} as const satisfies Record<string, readonly string[]>;

/**
 * The guide of /contact, in the order it is shown. It is the same for
 * everyone who can open the list (permission `contacts`, which every contact
 * endpoint asks for): its buttons have no further gate. Without the permission
 * the list fails to load and the guide does not start. The steps about the
 * rows need contacts; without any `empty` takes their place.
 */
export const CONTACT_TOUR: TourDefinition<ContactTourStepId> = {
  key: "contacts",
  // Raise it by 2: the number below it is the guide without contacts.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "add", targets: ["contact-add"], placement: "bottom-start" },
    { id: "import", targets: ["contact-import"], placement: "bottom-start" },
    { id: "history", targets: ["contact-history"], placement: "bottom-start" },
    { id: "filters", targets: ["table-filters"], placement: "bottom-start" },
    { id: "search", targets: ["table-search", "table-sort"] },
    { id: "row", targets: ["table-row"], first: 1, placement: "bottom-start" },
    { id: "select", targets: ["row-select"], first: 2, placement: "right" },
    { id: "actions", targets: ["row-actions"], first: 1, placement: "left" },
    { id: "empty", targets: ["table-empty"], placement: "top" },
    { id: "view", targets: ["table-view"] },
  ],
};

/** The same guide while the list is empty: who finished it sees the full one once there are contacts. */
export const CONTACT_EMPTY_TOUR: TourDefinition<ContactTourStepId> = {
  ...CONTACT_TOUR,
  version: CONTACT_TOUR.version - 1,
};
