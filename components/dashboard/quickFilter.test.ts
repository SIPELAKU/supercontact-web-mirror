import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { highlightedQuickFilter } from "./quickFilter";

// Home (Beranda) and Analytics: once a whole date range is picked, the quick
// filter ("30 Hari Terakhir" / "Bulan Ini") no longer applies, so neither
// stays highlighted. With none highlighted, clicking one applies it again.
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const PAGES = {
    Home: read("components/dashboard/DashboardClient.tsx"),
    Analytics: read("components/analytics/AnalyticsDashboardClient.tsx"),
};
const from = new Date(2026, 11, 1);
const to = new Date(2026, 11, 15);

describe("highlightedQuickFilter", () => {
    it("highlights the quick filter while no range is picked", () => {
        expect(highlightedQuickFilter("thisMonth", null, null)).toBe("thisMonth");
        expect(highlightedQuickFilter("last30", null, null)).toBe("last30");
    });

    it("highlights none while a whole range is picked", () => {
        expect(highlightedQuickFilter("thisMonth", from, to)).toBe(false);
        expect(highlightedQuickFilter("last30", from, to)).toBe(false);
    });

    it("a half-picked range still uses the quick filter, so it stays highlighted", () => {
        expect(highlightedQuickFilter("thisMonth", from, null)).toBe("thisMonth");
        expect(highlightedQuickFilter("thisMonth", null, to)).toBe("thisMonth");
    });
});

describe.each(Object.entries(PAGES))("%s quick filter", (_, page) => {
    it("highlights by the shared rule", () => {
        expect(page).toContain('import { highlightedQuickFilter } from "@/components/dashboard/quickFilter";');
        expect(page).toContain("value={highlightedQuickFilter(quickFilter, dateFrom, dateTo)}");
        expect(page).not.toMatch(/<Tabs\s+value=\{quickFilter\}/);
    });

    it("the data follows the same rule: a whole range first, then the quick filter", () => {
        const params = page.slice(page.indexOf("function getParams()"));
        expect(params.indexOf("if (dateFrom && dateTo)")).toBeGreaterThan(-1);
        expect(params.indexOf("if (dateFrom && dateTo)")).toBeLessThan(params.indexOf('quickFilter === "last30"'));
    });

    it("picking a quick filter clears the range", () => {
        const change = page.slice(page.indexOf("value={highlightedQuickFilter(quickFilter, dateFrom, dateTo)}"));
        expect(change.slice(0, 300)).toMatch(/setQuickFilter\(val\);\s*setDateFrom\(null\);\s*setDateTo\(null\);/);
    });
});
