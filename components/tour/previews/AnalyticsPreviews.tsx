"use client";

import { useT } from "@/lib/hooks/useT";
import type { AnalyticsTourStepId } from "@/lib/tours/analytics";
import { HiddenValue, Panel } from "./parts";

/** The first line colours of the Sales Trend chart, in its order (the page's LINE_COLORS). A test compares them. */
export const TREND_COLORS = ["#3b82f6", "#ec4899", "#eab308"] as const;

// Made-up shapes, not anyone's sales: a line rising, one flat, one falling.
const LINES = ["4,46 40,40 76,42 112,30 148,26 184,18", "4,36 40,38 76,30 112,34 148,32 184,30", "4,22 40,28 76,34 112,32 148,40 184,44"];

/**
 * The Sales Trend card once deals are Won, for a period without any: the
 * salespeople's totals above the chart, then one line each. Names and totals
 * are the user's own, so grey bars.
 */
const TrendExample = () => {
  const text = useT().t.analyticsDashboard;
  return (
    <Panel className="flex-1 px-3 py-2.5">
      <div className="truncate text-[13px] font-semibold">{text.salesTrend}</div>
      <div className="mt-2 flex gap-3 rounded-md border border-gray-200 bg-gray-50 px-2 py-1.5 dark:bg-white/5">
        {TREND_COLORS.map((color) => (
          <span key={color} className="flex min-w-0 flex-1 items-center gap-1">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
            <HiddenValue width="70%" />
          </span>
        ))}
      </div>
      <svg viewBox="0 0 188 52" className="mt-2 h-[72px] w-full" aria-hidden="true">
        {[10, 26, 42].map((y) => (
          <line key={y} x1="0" x2="188" y1={y} y2={y} stroke="#e5e7eb" strokeDasharray="3 3" />
        ))}
        {LINES.map((points, i) => (
          <polyline key={points} points={points} fill="none" stroke={TREND_COLORS[i]} strokeWidth="2.2" strokeLinejoin="round" />
        ))}
      </svg>
      <div className="mt-1 flex justify-between gap-2">
        {["30%", "30%", "30%", "30%"].map((width, i) => (
          <HiddenValue key={i} width={width} className="justify-center" />
        ))}
      </div>
    </Panel>
  );
};

/** What the highlighted parts of /analytics/dashboard will show, by step. */
export const ANALYTICS_PREVIEWS: Partial<Record<AnalyticsTourStepId, React.ComponentType>> = {
  trendEmpty: TrendExample,
};
