import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cardPeriodKey, highlightedQuickFilter, periodToLoad } from "./quickFilter";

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
        expect(page).toMatch(/import \{[^}]*\bhighlightedQuickFilter\b[^}]*\} from "@\/components\/dashboard\/quickFilter";/);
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

describe("cardPeriodKey", () => {
    it("is the quick filter while no range is picked", () => {
        expect(cardPeriodKey("thisMonth", null, null)).toBe("thisMonth");
        expect(cardPeriodKey("last30", null, null)).toBe("last30");
    });

    it("is the range's days while a whole range is picked, whatever the quick filter", () => {
        expect(cardPeriodKey("thisMonth", from, to)).toBe("2026-12-01~2026-12-15");
        expect(cardPeriodKey("last30", from, to)).toBe("2026-12-01~2026-12-15");
        expect(cardPeriodKey("thisMonth", new Date(2026, 11, 1, 18, 30), new Date(2026, 11, 15, 9))).toBe("2026-12-01~2026-12-15");
    });

    it("is null while a range is half picked", () => {
        expect(cardPeriodKey("thisMonth", from, null)).toBeNull();
        expect(cardPeriodKey("thisMonth", null, to)).toBeNull();
    });
});

// What the Home page does: start on "Bulan Ini", then go through the states a
// user's clicks leave behind, loading when periodToLoad says so.
function loadsFor(states: Array<[string, Date | null, Date | null]>): number {
    let loaded = "thisMonth";
    let loads = 0;
    for (const [quick, dFrom, dTo] of states) {
        const next = periodToLoad(loaded, cardPeriodKey(quick, dFrom, dTo));
        if (next !== null) {
            loaded = next;
            loads++;
        }
    }
    return loads;
}

describe("periodToLoad: one load per change of period", () => {
    it("clicking 30 Hari Terakhir loads once", () => {
        expect(loadsFor([["last30", null, null]])).toBe(1);
    });

    it("clicking the quick filter that is already on loads nothing", () => {
        expect(loadsFor([["thisMonth", null, null]])).toBe(0);
    });

    it("going back to Bulan Ini after 30 Hari Terakhir loads again", () => {
        expect(loadsFor([["last30", null, null], ["thisMonth", null, null]])).toBe(2);
    });

    it("picking a range loads once, after the second date", () => {
        expect(loadsFor([["thisMonth", from, null]])).toBe(0);
        expect(loadsFor([["thisMonth", from, null], ["thisMonth", from, to]])).toBe(1);
    });

    it("clicking another quick filter while a range is picked loads once, not twice", () => {
        expect(loadsFor([["thisMonth", from, to], ["last30", null, null]])).toBe(2);
    });

    it("clicking the same quick filter while a range is picked loads once", () => {
        expect(loadsFor([["thisMonth", from, to], ["thisMonth", null, null]])).toBe(2);
    });

    it("clearing a half-picked range loads nothing: the figures are still the quick filter's", () => {
        expect(loadsFor([["thisMonth", from, null], ["thisMonth", null, null]])).toBe(0);
    });

    it("clearing a whole range loads once", () => {
        expect(loadsFor([["thisMonth", from, to], ["thisMonth", null, null]])).toBe(2);
    });

    it("a half pick after a whole range keeps that range's figures until the second date", () => {
        const other = new Date(2026, 10, 3);
        expect(loadsFor([["thisMonth", from, to], ["thisMonth", other, null]])).toBe(1);
        expect(loadsFor([["thisMonth", from, to], ["thisMonth", other, null], ["thisMonth", other, to]])).toBe(2);
    });
});

describe("the Home page loads once per change of period", () => {
    const home = PAGES.Home;

    it("has one effect for the period, keyed by cardPeriodKey", () => {
        expect(home).toContain("const periodKey = cardPeriodKey(quickFilter, dateFrom, dateTo);");
        expect(home).toContain("}, [periodKey]);");
        const effect = home.slice(home.indexOf("const periodKey = cardPeriodKey"), home.indexOf("}, [periodKey]);"));
        expect(effect).toContain("periodToLoad(loadedPeriod.current, periodKey)");
        expect(effect).toContain("fetchAll();");
    });

    it("remembers the period it loaded, so going back to the first one loads again", () => {
        // Without it, Bulan Ini -> 30 Hari Terakhir -> Bulan Ini would load nothing on the
        // last click and keep showing the last 30 days.
        expect(home).toMatch(
            /const next = periodToLoad\(loadedPeriod\.current, periodKey\);\n\s+if \(next === null\) return;\n\s+loadedPeriod\.current = next;\n\s+fetchAll\(\);/,
        );
    });

    it("no longer has an effect for the quick filter and another for the dates", () => {
        expect(home).not.toMatch(/\}, \[quickFilter\]\);/);
        expect(home).not.toMatch(/\}, \[dateFrom, dateTo/);
    });

    it("does not load again on the first render: the mount effect already does", () => {
        expect(home).toContain("const loadedPeriod = useRef(periodKey ?? quickFilter);");
    });
});
