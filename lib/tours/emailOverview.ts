import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type EmailOverviewTourStepId = keyof Dictionary["tour"]["emailOverview"];

/**
 * The guide of /email-marketing (the Overview page), in the order it is shown.
 * The page is in everyone's menu (the overview endpoint takes any of the three
 * module permissions), and so is the guide. The four cards drop out when the
 * figures fail to load. `latest` and `status` need a campaign in the list;
 * without any, `empty` takes their place.
 */
export const EMAIL_OVERVIEW_TOUR: TourDefinition<EmailOverviewTourStepId> = {
  key: "email-marketing.overview",
  // Raise it by 2: the number below it is the guide without campaigns.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "add", targets: ["email-add-campaign"] },
    { id: "audience", targets: ["email-stat-audience"], placement: "bottom-start" },
    { id: "sent", targets: ["email-stat-sent"] },
    { id: "openRate", targets: ["email-stat-open-rate"] },
    // The list's title (with View all) and its rows; on a low screen the title and one row, so the card fits above.
    { id: "latest", targets: ["email-latest-head", "email-latest-row"], firstWhenSmall: 2, placement: "top" },
    { id: "status", targets: ["email-campaign-status"], placement: "left" },
    { id: "empty", targets: ["email-latest-empty"], placement: "top" },
  ],
};

/** The same guide while there is no campaign yet: who finished it sees the full one once there are campaigns. */
export const EMAIL_OVERVIEW_EMPTY_TOUR: TourDefinition<EmailOverviewTourStepId> = {
  ...EMAIL_OVERVIEW_TOUR,
  version: EMAIL_OVERVIEW_TOUR.version - 1,
};
