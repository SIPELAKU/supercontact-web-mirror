import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type AnalyticsTourStepId = keyof Dictionary["tour"]["analytics"];

/**
 * The guide of /analytics/dashboard, in the order it is shown. The page needs
 * the "analytics" permission (so does every API it calls, Export included),
 * so every step is for everyone who has the page. `trend` needs a Won deal in
 * the period; without any, `trendEmpty` shows an example instead.
 */
export const ANALYTICS_TOUR: TourDefinition<AnalyticsTourStepId> = {
  key: "analytics.dashboard",
  // Raise it by 2: the number below it is the guide without Won deals.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "period", targets: ["analytics-date-range", "analytics-quick-filter"] },
    { id: "export", targets: ["analytics-export-format", "analytics-export"] },
    { id: "sales", targets: ["analytics-stat-sales"], placement: "bottom-start" },
    { id: "conversion", targets: ["analytics-stat-conversion"] },
    { id: "topPerformer", targets: ["analytics-stat-top"] },
    { id: "average", targets: ["analytics-stat-average"] },
    { id: "trend", targets: ["analytics-trend"], placement: "top" },
    { id: "trendEmpty", targets: ["analytics-trend-empty"], placement: "top" },
    { id: "team", targets: ["analytics-team"], placement: "top" },
    { id: "ranking", targets: ["analytics-ranking"], placement: "top" },
    { id: "activity", targets: ["analytics-activity"], placement: "top" },
  ],
};

/** The same guide while the period has no Won deal: who finished it sees the full one once there are some. */
export const ANALYTICS_EMPTY_TOUR: TourDefinition<AnalyticsTourStepId> = {
  ...ANALYTICS_TOUR,
  version: ANALYTICS_TOUR.version - 1,
};
