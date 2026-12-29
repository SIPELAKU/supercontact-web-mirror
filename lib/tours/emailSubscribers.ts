import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type EmailSubscriberTourStepId = keyof Dictionary["tour"]["emailSubscribers"];

/**
 * What SubscribersTable has, for the pictures, in the same order (the keys of
 * `t.emailSubscribers.columns`, and the ids of its row actions). A test
 * compares it with SubscribersTable. Every column but Mailing Lists can be
 * sorted (the API's allow-list in subscriber_repository.py): `sortable` is
 * what the Sort picture lists.
 */
export const EMAIL_SUBSCRIBER_TABLE = {
  columns: ["email", "name", "company", "position", "mailingLists"],
  sortable: ["email", "name", "company", "position"],
  rowActions: ["edit", "duplicate", "delete"],
  // Shown as an icon next to ⋮ (placement "quick"), not in the menu.
  quickActions: ["delete"],
} as const satisfies Record<string, readonly string[]>;

/**
 * The guide of /email-marketing/subscribers, in the order it is shown. It is
 * the same for everyone who can open the list (permission `subscribers`, which
 * every subscriber endpoint asks for): its buttons have no further gate.
 * Without the permission the list fails to load and the guide does not start.
 * The page has no filters. The steps about the rows, and the ⋮ menu with its
 * one item (Delete all subscribers), need subscribers; without any `empty`
 * takes their place.
 */
export const EMAIL_SUBSCRIBER_TOUR: TourDefinition<EmailSubscriberTourStepId> = {
  key: "email-marketing.subscribers",
  // Raise it by 2: the number below it is the guide without subscribers.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "add", targets: ["subscriber-add"] },
    { id: "import", targets: ["subscriber-import"] },
    { id: "history", targets: ["subscriber-history"] },
    { id: "more", targets: ["subscriber-more"] },
    { id: "search", targets: ["table-search", "table-sort"] },
    // Under the page header and its buttons, the first row of a low laptop screen has no room for the card.
    { id: "row", targets: ["table-row"], first: 1, startWhenSmall: true, placement: "bottom-start" },
    { id: "select", targets: ["row-select"], first: 2, placement: "right" },
    // The delete icon and ⋮ of the first row: one quick action per row.
    { id: "actions", targets: ["row-quick", "row-actions"], first: 2, placement: "left" },
    { id: "empty", targets: ["table-empty"], placement: "top" },
    { id: "view", targets: ["table-view"] },
  ],
};

/** The same guide while the list is empty: who finished it sees the full one once there are subscribers. */
export const EMAIL_SUBSCRIBER_EMPTY_TOUR: TourDefinition<EmailSubscriberTourStepId> = {
  ...EMAIL_SUBSCRIBER_TOUR,
  version: EMAIL_SUBSCRIBER_TOUR.version - 1,
};
