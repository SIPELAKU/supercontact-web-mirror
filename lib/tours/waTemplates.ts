import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type WaTemplateTourStepId = keyof Dictionary["tour"]["waTemplates"];

/**
 * What BroadcastTemplatesTable has, for the pictures, in the same order (the
 * keys of `t.waTemplates.columns`, its filters and row actions). A test
 * compares it with the table. Content type is the one column the API does not
 * sort by.
 */
export const WA_TEMPLATE_TABLE = {
  columns: ["name", "language", "contentType", "approvalStatus", "updated"],
  sortable: ["name", "language", "approvalStatus", "updated"],
  filters: ["status", "language"],
  rowActions: ["duplicate", "delete"],
} as const satisfies Record<string, readonly string[]>;

/**
 * The guide of /whatsapp-marketing/template-broadcasting, in the order it is
 * shown. It is the same for everyone who can open the page (permission
 * `omnichannel:setup`, which the menu and every template endpoint ask for).
 * The account picker shows only when the company has more than one WhatsApp
 * account; with one its step is left out. Without any account the page cannot
 * be used yet, so it has no guide (BroadcastTemplatesClient). The steps about
 * the rows need a template; without any, `empty` takes their place.
 */
export const WA_TEMPLATE_TOUR: TourDefinition<WaTemplateTourStepId> = {
  key: "whatsapp-marketing.templates",
  // Raise it by 2: the number below it is the guide without templates.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "account", targets: ["template-account"], placement: "bottom-start" },
    { id: "create", targets: ["template-create"], placement: "bottom-start" },
    { id: "filters", targets: ["table-filters"], placement: "bottom-start" },
    { id: "search", targets: ["table-search", "table-sort"] },
    // Before the row: what the statuses mean, then where a template is submitted.
    { id: "status", targets: ["template-status"], first: 1, placement: "bottom-start" },
    { id: "row", targets: ["table-row"], first: 1, placement: "bottom-start" },
    { id: "select", targets: ["row-select"], first: 2, placement: "right" },
    { id: "actions", targets: ["row-actions"], first: 1, placement: "left" },
    { id: "empty", targets: ["table-empty"], placement: "top" },
    { id: "view", targets: ["table-view"] },
  ],
};

/** The same guide while the list is empty: who finished it sees the full one once there are templates. */
export const WA_TEMPLATE_EMPTY_TOUR: TourDefinition<WaTemplateTourStepId> = {
  ...WA_TEMPLATE_TOUR,
  version: WA_TEMPLATE_TOUR.version - 1,
};
