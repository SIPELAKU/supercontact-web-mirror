import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { statTrend, statTrendSign } from "@/lib/utils/statTrend";
import { id } from "@/lib/constants/i18n/id";
import { en } from "@/lib/constants/i18n/en";

// Dashboard (menu Home), TASK_2026_12_29_FE.md:
// - since API 1.198.0 the export needs the "analytics" permission (403 without);
// - the Top Deals change is a percent;
// - a 0% change ("flat") is neither a rise nor a fall.
const read = (path: string) => readFileSync(path, "utf8");
const PAGE = read("components/dashboard/DashboardClient.tsx");
const CARD = read("components/ui/card-stat.tsx");

const between = (code: string, start: string, end: string) => {
  const from = code.indexOf(start);
  expect(from).toBeGreaterThan(-1);
  return code.slice(from, code.indexOf(end, from));
};

describe("Export only for a role with the analytics permission", () => {
  it("asks the account's permissions for analytics", () => {
    expect(PAGE).toContain('const canExport = can("analytics");');
  });

  it("shows the format picker only with the permission", () => {
    expect(between(PAGE, "{canExport && (", "</Box>")).toContain("t.dashboard.selectFormat");
  });

  it("shows the Export button only with the permission, quick filters to the right without it", () => {
    const blocks = PAGE.split("{canExport && (");
    expect(blocks).toHaveLength(3);
    expect(blocks[2].slice(0, blocks[2].indexOf("</Button>"))).toContain("onClick={handleExport}");
    expect(PAGE).toContain('justifyContent: canExport ? "space-between" : "flex-end"');
  });

  it("tells the user when a download fails, and why on a 403", () => {
    const failure = between(PAGE, "const handleExport", "finally");
    expect(failure).toContain("notify.error(t.dashboard.exportFailed");
    expect(failure).toContain("err?.response?.status === 403");
    expect(failure).toContain("? t.dashboard.exportNoAccess");
    expect(failure).toContain(": t.dashboard.exportFailedDescription");
  });

  it("has the texts in both languages", () => {
    for (const lang of [id, en]) {
      expect(lang.dashboard.exportFailed).toBeTruthy();
      expect(lang.dashboard.exportFailedDescription).toBeTruthy();
      expect(lang.dashboard.exportNoAccess).toContain('"analytics"');
    }
  });
});

describe("stat card changes", () => {
  it("maps the API's trend: up rises, down falls, flat or unknown is no change", () => {
    expect(statTrend("up")).toBe("positive");
    expect(statTrend("down")).toBe("negative");
    expect(statTrend("flat")).toBe("neutral");
    expect(statTrend(undefined)).toBe("neutral");
  });

  it("signs a rise with +, a fall with -, no change with nothing", () => {
    expect(statTrendSign("positive")).toBe("+");
    expect(statTrendSign("negative")).toBe("-");
    expect(statTrendSign("neutral")).toBe("");
  });

  it("all three Dashboard cards use the mapping", () => {
    expect(PAGE).toContain("trend: statTrend(summary.total_sales_growth.trend),");
    expect(PAGE).toContain("trend: statTrend(summary.top_deals_growth.trend),");
    expect(PAGE).toContain("trend: statTrend(summary.average_deal_growth.trend),");
    expect(PAGE).not.toContain('=== "down" ? "negative" : "positive"');
  });

  it("shows the Top Deals change as a percent, not as a number of deals", () => {
    expect(PAGE).toContain("trendNumber: `${Math.abs(summary.top_deals_growth.percent).toFixed(0)}%`,");
    expect(PAGE).not.toContain("top_deals_growth.percent).toFixed(0) })");
  });

  it("draws no change in grey without a sign", () => {
    expect(CARD).toContain('trend === "neutral" ? "text.secondary"');
    expect(CARD).toContain("`(${statTrendSign(trend)}${trendNumber})`");
  });
});
