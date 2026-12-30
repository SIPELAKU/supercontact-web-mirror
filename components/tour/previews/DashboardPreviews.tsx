"use client";

import { ChevronDown, X } from "lucide-react";
import { DEFAULT_PRODUCT_RANGE } from "@/components/dashboard/productPerformance";
import { useT } from "@/lib/hooks/useT";
import type { DashboardTourStepId } from "@/lib/tours/dashboard";
import { cn } from "@/lib/utils";
import { HiddenValue, Panel } from "./parts";

/** The columns of the Detail window's table, in its order (keys of `t.dashboard.detailModal`). A test compares them. */
export const DETAIL_COLUMNS = ["product", "unitsSold", "wonDeals"] as const;

/** The columns of the Top Deal table, in its order (keys of `t.dashboard.columns`). A test compares them. */
export const TOP_DEAL_COLUMNS = ["date", "salesperson", "customer", "dealValue", "status"] as const;

/**
 * The Detail window of Product Performance: its title, the period box with
 * the card's first period, and the table. The products and their figures are
 * the user's own, so grey bars.
 */
const ProductDetail = () => {
  const text = useT().t.dashboard;
  return (
    <Panel className="flex-1 px-3 py-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-[13px] font-semibold">{text.productPerformance}</div>
          <div className="truncate text-[10px] text-gray-500">{text.productSubtitle}</div>
        </div>
        <X size={12} className="mt-0.5 shrink-0 text-gray-500" />
      </div>
      <div className="mt-2 flex w-28 items-center gap-1 rounded border border-gray-300 px-1.5 py-1 text-[10px]">
        <span className="truncate">{text.productRanges[DEFAULT_PRODUCT_RANGE]}</span>
        <ChevronDown size={10} className="ml-auto shrink-0 text-gray-500" />
      </div>
      <div className="mt-2 overflow-hidden rounded border border-gray-200">
        <div className="grid grid-cols-[1.6fr_1fr_1fr] gap-2 bg-gray-50 px-2 py-1 text-[9.5px] font-semibold text-gray-600">
          {DETAIL_COLUMNS.map((id) => (
            <span key={id} className="truncate">
              {text.detailModal[id]}
            </span>
          ))}
        </div>
        {["78%", "64%", "70%"].map((width) => (
          <div key={width} className="grid grid-cols-[1.6fr_1fr_1fr] gap-2 border-t border-gray-200 px-2 py-1">
            <HiddenValue width={width} />
            <HiddenValue width="40%" />
            <HiddenValue width="30%" />
          </div>
        ))}
      </div>
    </Panel>
  );
};

/**
 * The Top Deal table once deals are Won, for a period without any: every
 * value grey but the status, drawn as the page draws a won one (green). The
 * status is the deal's stage, as the API sends it; "Closed - Won" is the
 * default Won stage.
 */
const TopDealsExample = () => {
  const text = useT().t.dashboard;
  const grid = "grid grid-cols-[1fr_1fr_1.2fr_1fr_1.1fr] items-center gap-2 px-2.5";
  return (
    <Panel className="flex-1 py-0">
      <div className={cn(grid, "bg-[#EEF2FD] py-1.5 text-[9.5px] font-semibold dark:bg-white/10")}>
        {TOP_DEAL_COLUMNS.map((id) => (
          <span key={id} className="truncate">
            {text.columns[id]}
          </span>
        ))}
      </div>
      {["70%", "62%", "75%"].map((width) => (
        <div key={width} className={cn(grid, "border-t border-gray-200 py-1.5")}>
          <HiddenValue width={width} />
          <HiddenValue width="68%" />
          <HiddenValue width="80%" />
          <HiddenValue width="72%" />
          <span className="flex min-w-0">
            <span className="truncate rounded-md border border-[#16a34a]/30 bg-[#dcfce7] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#16a34a] dark:bg-[#16a34a]/20 dark:text-[#4ade80]">
              {text.stages.closedWon}
            </span>
          </span>
        </div>
      ))}
    </Panel>
  );
};

/** What the highlighted parts of /dashboard open or will show, by step. */
export const DASHBOARD_PREVIEWS: Partial<Record<DashboardTourStepId, React.ComponentType>> = {
  productDetail: ProductDetail,
  topDealsEmpty: TopDealsExample,
};
