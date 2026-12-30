import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type DashboardTourStepId = keyof Dictionary["tour"]["dashboard"];

/**
 * The guide of /dashboard (Home), in the order it is shown. Everyone who is
 * signed in has the page, and so the guide; Export needs the "analytics"
 * permission, so without it that step is left out. The Weekly / Monthly
 * switch of the funnel gets no step. `topDeals` needs a Won deal in the
 * period; without any, `topDealsEmpty` shows an example instead.
 */
export const DASHBOARD_TOUR: TourDefinition<DashboardTourStepId> = {
  key: "dashboard",
  // Raise it by 2: the number below it is the guide without Won deals.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "period", targets: ["dashboard-date-range", "dashboard-quick-filter"] },
    { id: "export", targets: ["dashboard-export-format", "dashboard-export"] },
    { id: "sales", targets: ["dashboard-stat-sales"], placement: "bottom-start" },
    { id: "deals", targets: ["dashboard-stat-deals"] },
    { id: "average", targets: ["dashboard-stat-average"] },
    { id: "funnel", targets: ["dashboard-funnel"], placement: "top" },
    { id: "products", targets: ["dashboard-products"], placement: "top" },
    { id: "productDetail", targets: ["dashboard-product-detail"], placement: "left" },
    { id: "topDeals", targets: ["dashboard-top-deals"], placement: "top" },
    { id: "topDealsEmpty", targets: ["dashboard-top-deals-empty"], placement: "top" },
  ],
};

/** The same guide while the period has no Won deal: who finished it sees the full one once there are some. */
export const DASHBOARD_EMPTY_TOUR: TourDefinition<DashboardTourStepId> = {
  ...DASHBOARD_TOUR,
  version: DASHBOARD_TOUR.version - 1,
};
