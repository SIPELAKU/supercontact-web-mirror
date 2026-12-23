import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type EmailCampaignTourStepId = keyof Dictionary["tour"]["emailCampaigns"];

/**
 * What CampaignsTable has, for the pictures, in the same order (the keys of
 * `t.emailCampaigns.columns`, and the ids of its row actions). A test compares
 * it with CampaignsTable. Every column can be sorted: each column id is a key
 * the API sorts by (campaign_repository.py).
 */
export const EMAIL_CAMPAIGN_TABLE = {
  columns: ["subject", "status", "recipients", "delivered", "opened", "openRate", "sent", "createdBy"],
  // The four numbers of a campaign, side by side; the `numbers` step points at them.
  numbers: ["recipients", "delivered", "opened", "openRate"],
  rowActions: ["stop", "resend", "edit", "duplicate", "delete"],
} as const satisfies Record<string, readonly string[]>;

/**
 * The guide of /email-marketing/campaigns, in the order it is shown. It is the
 * same for everyone who can open the list (permission `campaigns`, which every
 * campaign endpoint asks for): its buttons have no further gate. Without the
 * permission the list fails to load and the guide does not start. The steps
 * about the rows need a campaign; without any, `empty` takes their place.
 */
export const EMAIL_CAMPAIGN_TOUR: TourDefinition<EmailCampaignTourStepId> = {
  key: "email-marketing.campaigns",
  // Raise it by 2: the number below it is the guide without campaigns.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "add", targets: ["campaign-add"] },
    { id: "filters", targets: ["table-filters"], placement: "bottom-start" },
    { id: "search", targets: ["table-search", "table-sort"] },
    // Before the row: what its status and its numbers mean.
    { id: "status", targets: ["campaign-status"], first: 1, startWhenSmall: true, placement: "bottom-start" },
    // Only the first row's numbers carry the anchor, so a hidden column cannot pull in the second row.
    { id: "numbers", targets: ["campaign-numbers"], startWhenSmall: true, placement: "bottom" },
    // Under the page header, the first row of a low laptop screen has no room for the card.
    { id: "row", targets: ["table-row"], first: 1, startWhenSmall: true, placement: "bottom-start" },
    { id: "select", targets: ["row-select"], first: 2, placement: "right" },
    { id: "actions", targets: ["row-actions"], first: 1, placement: "left" },
    { id: "empty", targets: ["table-empty"], placement: "top" },
    { id: "view", targets: ["table-view"] },
  ],
};

/** The same guide while the list is empty: who finished it sees the full one once there are campaigns. */
export const EMAIL_CAMPAIGN_EMPTY_TOUR: TourDefinition<EmailCampaignTourStepId> = {
  ...EMAIL_CAMPAIGN_TOUR,
  version: EMAIL_CAMPAIGN_TOUR.version - 1,
};
