import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { ANALYTICS_PREVIEWS, TREND_COLORS } from "./AnalyticsPreviews";
import { checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const PAGE_CODE = read("components/analytics/AnalyticsDashboardClient.tsx");
const PICTURES_CODE = read("components/tour/previews/AnalyticsPreviews.tsx");

describe("the pictures of the Analytics dashboard guide", () => {
  it("draw the trend lines in the chart's first colours, in its order", () => {
    const colors = PAGE_CODE.match(/const LINE_COLORS = \[([^\]]+)\]/)![1].match(/#[0-9a-f]{6}/gi)!;
    expect(colors.slice(0, TREND_COLORS.length)).toEqual([...TREND_COLORS]);
  });

  it("draw three lines at most, as many as the chart asks the API for", () => {
    // useSalesTrend is called without a limit, and the API's default is 3 salespeople.
    expect(PAGE_CODE).toContain('useSalesTrend("weekly", dateFromStr, dateToStr);');
    expect(TREND_COLORS).toHaveLength(3);
  });

  it("carry the card's title, and the totals above the chart as grey bars", () => {
    expect(PICTURES_CODE).toContain("{text.salesTrend}");
    expect(PICTURES_CODE).toContain('<HiddenValue width="70%" />');
  });

  checkPreviews("analytics", ANALYTICS_PREVIEWS);
  checkNoRecordData(ANALYTICS_PREVIEWS, ["trendEmpty"]);
});
