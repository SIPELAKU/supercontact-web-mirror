import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type EmailMailingListTourStepId = keyof Dictionary["tour"]["emailMailingLists"];

/**
 * What MailingListsTable has, for the pictures, in the same order (the keys of
 * `t.emailLists.columns`, and the ids of its row actions). A test compares it
 * with the table. The API sorts by every column (mailing_list_repository.py).
 */
export const EMAIL_MAILING_LIST_TABLE = {
  columns: ["name", "subscribers", "created"],
  rowActions: ["edit", "delete"],
} as const satisfies Record<string, readonly string[]>;

/**
 * The guide of /email-marketing/mailing-lists, in the order it is shown. It is
 * the same for everyone who can open the page (permission `mailing_lists`,
 * which every mailing list endpoint asks for): its buttons have no further
 * gate. The table has no filters and no ticking, so neither has a step. The
 * steps about the rows need a list; without any, `empty` takes their place.
 */
export const EMAIL_MAILING_LIST_TOUR: TourDefinition<EmailMailingListTourStepId> = {
  key: "email-marketing.mailing-lists",
  // Raise it by 2: the number below it is the guide without mailing lists.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "add", targets: ["mailing-list-add"] },
    { id: "search", targets: ["table-search", "table-sort"] },
    // Before the row: who the number counts, and who a campaign to the list reaches.
    { id: "count", targets: ["mailing-list-count"], first: 1, placement: "bottom-start" },
    // Under the page header, the first row of a low laptop screen has no room for the card.
    { id: "row", targets: ["table-row"], first: 1, startWhenSmall: true, placement: "bottom-start" },
    { id: "actions", targets: ["row-actions"], first: 1, placement: "left" },
    { id: "empty", targets: ["table-empty"], placement: "top" },
    { id: "view", targets: ["table-view"] },
  ],
};

/** The same guide while the page has no list: who finished it sees the full one once there are lists. */
export const EMAIL_MAILING_LIST_EMPTY_TOUR: TourDefinition<EmailMailingListTourStepId> = {
  ...EMAIL_MAILING_LIST_TOUR,
  version: EMAIL_MAILING_LIST_TOUR.version - 1,
};
