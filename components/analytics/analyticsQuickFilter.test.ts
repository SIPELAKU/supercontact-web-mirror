import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Analytics: once a date range is picked, the quick filter ("30 Hari
// Terakhir" / "Bulan Ini") no longer applies, so neither stays highlighted.
const PAGE = readFileSync("components/analytics/AnalyticsDashboardClient.tsx", "utf8").replace(/\r\n/g, "\n");

describe("Analytics quick filter", () => {
    it("knows when a whole date range is picked", () => {
        expect(PAGE).toContain("const usesDateRange = !!(dateFrom && dateTo);");
    });

    it("highlights no quick filter while a date range is used", () => {
        expect(PAGE).toContain("value={usesDateRange ? false : quickFilter}");
        expect(PAGE).not.toMatch(/<Tabs\s+value=\{quickFilter\}/);
    });

    it("the data follows the same rule: a date range first, then the quick filter", () => {
        const params = PAGE.slice(PAGE.indexOf("function getParams()"), PAGE.indexOf("function getTeamParams()"));
        expect(params.indexOf("if (dateFrom && dateTo)")).toBeGreaterThan(-1);
        expect(params.indexOf("if (dateFrom && dateTo)")).toBeLessThan(params.indexOf('quickFilter === "last30"'));
    });

    it("picking a quick filter clears the date range", () => {
        const change = PAGE.slice(PAGE.indexOf("value={usesDateRange ? false : quickFilter}"));
        expect(change.slice(0, 300)).toMatch(/setQuickFilter\(val\);\s*setDateFrom\(null\);\s*setDateTo\(null\);/);
    });
});
