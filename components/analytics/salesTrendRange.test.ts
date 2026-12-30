import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { id } from "@/lib/constants/i18n/id";
import { en } from "@/lib/constants/i18n/en";
import { formatText } from "@/lib/utils/language";
import { formatDateShort } from "@/lib/utils/priceGrid";

// Analytics > Sales Trend: the subtitle says the range the chart shows,
// not a fixed "This Week".
const PAGE = readFileSync("components/analytics/AnalyticsDashboardClient.tsx", "utf8");

describe("Sales Trend subtitle shows the picked range", () => {
    it("fills the subtitle with the same dates the trend is fetched with", () => {
        expect(PAGE).toContain('useSalesTrend("weekly", dateFromStr, dateToStr)');
        const subtitle = PAGE.slice(PAGE.indexOf("formatText(text.salesTrendSubtitle"), PAGE.indexOf("})}", PAGE.indexOf("formatText(text.salesTrendSubtitle")));
        expect(subtitle).toContain("from: formatDateShort(dateFromStr, dateLocale(language))");
        expect(subtitle).toContain("to: formatDateShort(dateToStr, dateLocale(language))");
        expect(PAGE).not.toMatch(/\{text\.salesTrendSubtitle\}/);
    });

    it("no longer says This Week", () => {
        expect(id.analyticsDashboard.salesTrendSubtitle).not.toMatch(/Minggu Ini/);
        expect(en.analyticsDashboard.salesTrendSubtitle).not.toMatch(/This Week/);
    });

    it("says per day: each point of the chart is one day", () => {
        // The page asks the API for period "weekly", which still gives one point
        // per day from date_from to date_to (labels such as 02 Dec, 03 Dec).
        expect(id.analyticsDashboard.salesTrendSubtitle).toMatch(/per hari/);
        expect(en.analyticsDashboard.salesTrendSubtitle).toMatch(/^Daily /);
        expect(id.analyticsDashboard.salesTrendSubtitle).not.toMatch(/minggu/i);
        expect(en.analyticsDashboard.salesTrendSubtitle).not.toMatch(/week/i);
    });

    it("both languages carry the two dates", () => {
        for (const dict of [id, en]) {
            expect(dict.analyticsDashboard.salesTrendSubtitle).toContain("{from}");
            expect(dict.analyticsDashboard.salesTrendSubtitle).toContain("{to}");
        }
    });

    it("reads as a range", () => {
        const from = formatDateShort("2026-12-01", "id-ID");
        const to = formatDateShort("2026-12-29", "id-ID");
        expect(formatText(id.analyticsDashboard.salesTrendSubtitle, { from, to })).toBe(
            `Tren performa per hari, ${from} \u2013 ${to}`
        );
        expect(formatText(en.analyticsDashboard.salesTrendSubtitle, { from: "Dec 1, 2026", to: "Dec 29, 2026" })).toBe(
            "Daily performance trend, Dec 1, 2026 \u2013 Dec 29, 2026"
        );
    });
});
