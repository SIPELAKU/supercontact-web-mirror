import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { statTrend, statTrendSign, statTrendTone } from "@/lib/utils/statTrend";
import { exportFailureDescription } from "./exportFailure";
import { id } from "@/lib/constants/i18n/id";
import { en } from "@/lib/constants/i18n/en";

// Dashboard (menu Home):
// - since API 1.198.0 the export needs the "analytics" permission (403 without);
// - the Top Deals change is a percent;
// - a 0% change ("flat") is neither a rise nor a fall.
const read = (path: string) => readFileSync(path, "utf8");
const PAGE = read("components/dashboard/DashboardClient.tsx");
const CARD = read("components/ui/card-stat.tsx");
const ANALYTICS = read("components/analytics/AnalyticsDashboardClient.tsx");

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
    const text = id.dashboard;
    expect(exportFailureDescription({ response: { status: 403 } }, text)).toBe(text.exportNoAccess);
    expect(exportFailureDescription({ response: { status: 500 } }, text)).toBe(text.exportFailedDescription);
    expect(exportFailureDescription(new Error("Network Error"), text)).toBe(text.exportFailedDescription);
    expect(exportFailureDescription(null, text)).toBe(text.exportFailedDescription);
    expect(between(PAGE, "const handleExport", "finally")).toContain("notifyExportFailed(err, t.dashboard);");
  });

  it("the Analytics Dashboard, on the same export, tells it too", () => {
    expect(between(ANALYTICS, "const handleExport", "finally")).toContain("notifyExportFailed(err, shared);");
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
    expect(statTrendTone("neutral")).toBe("none");
    expect(statTrendSign("neutral")).toBe("");
    expect(CARD).toContain('tone === "bad" ? "error.main" : tone === "good" ? "success.main" : "text.secondary"');
    expect(CARD).toContain("`(${statTrendSign(trend)}${trendNumber})`");
  });
});

// The Dashboard counts a deal on the day it last changed, the Analytics
// Dashboard on its expected close date: the figures can differ on purpose
// (BE, 2026-12-29), and each page says so under its Filters title.
describe("which deal date each page counts by", () => {
  it("is said under the Filters title of both pages", () => {
    expect(PAGE).toMatch(/\{t\.dashboard\.filters\}\s*<\/Typography>\s*<DateBasisNote text=\{t\.dashboard\.dateBasis\} \/>/);
    expect(ANALYTICS).toMatch(/\{shared\.filters\}\s*<\/Typography>\s*<DateBasisNote text=\{text\.dateBasis\} \/>/);
  });

  it("names the right date on each page, in both languages", () => {
    expect(id.dashboard.dateBasis).toContain("tanggal deal terakhir berubah");
    expect(id.dashboard.dateBasis).toContain("Ekspor");
    // The Analytics page downloads from the Dashboard's export: its file counts like the Dashboard.
    expect(id.analyticsDashboard.dateBasis).toMatch(/^Angka di layar ini dihitung dari perkiraan tanggal tutup/);
    expect(id.analyticsDashboard.dateBasis).toContain("File Ekspor dan Dasbor di Beranda memakai tanggal deal terakhir berubah");
    expect(en.dashboard.dateBasis).toContain("the date they last changed");
    expect(en.analyticsDashboard.dateBasis).toMatch(/^Figures on screen count deals by their expected close date/);
    expect(en.analyticsDashboard.dateBasis).toContain("The Export file and the Dashboard on Home use the date a deal last changed");
  });
});
