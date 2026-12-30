import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import CardStatistik, { type UserStatType } from "@/components/ui/card-stat";

// Analytics stat cards: a 0% change ("flat") is no change, not a rise, and the
// Top Performer card has nothing to compare with, so it shows no change.
vi.stubGlobal("React", React);

const PAGE = readFileSync("components/analytics/AnalyticsDashboardClient.tsx", "utf8");

const between = (code: string, start: string, end: string) => {
    const from = code.indexOf(start);
    expect(from).toBeGreaterThan(-1);
    const to = code.indexOf(end, from + start.length);
    expect(to).toBeGreaterThan(-1);
    return code.slice(from, to);
};

const Icon = () => null;
const card = (props: Partial<UserStatType>) =>
    renderToStaticMarkup(
        React.createElement(CardStatistik, { title: "Total", stats: "Rp 1", avatarIcon: Icon, subtitle: "vs periode sebelumnya", ...props })
    );

describe("the stat card", () => {
    it("signs a rise and a fall", () => {
        expect(card({ trend: "positive", trendNumber: "12%" })).toContain("(+12%)");
        expect(card({ trend: "negative", trendNumber: "3%" })).toContain("(-3%)");
    });

    it("shows no change without a sign", () => {
        const html = card({ trend: "neutral", trendNumber: "0%" });
        expect(html).toContain("(0%)");
        expect(html).not.toContain("(+0%)");
    });

    it("shows no change at all when there is nothing to compare", () => {
        const html = card({});
        // No "(...)" text at all: not "(0%)", not "(undefined)".
        expect(html).not.toMatch(/>\([^<]*\)</);
        expect(html).not.toContain("undefined");
        expect(html).toContain("vs periode sebelumnya");
        expect(html).toContain("Rp 1");
    });

    it("a number without a trend counts as no change", () => {
        expect(card({ trendNumber: "5%" })).toContain("(5%)");
    });
});

describe("Analytics cards", () => {
    const cards = between(PAGE, "const analyticsCardData", "}, [summary, text, shared]);");

    it("map the API's trend the same way as the Dashboard", () => {
        expect(PAGE).toContain('import { statTrend } from "@/lib/utils/statTrend";');
        expect(cards).toContain("trend: statTrend(summary.total_sales.trend),");
        expect(cards).toContain("trend: statTrend(summary.conversion_rate.trend),");
        expect(cards).toContain("trend: statTrend(summary.avg_deal_size.trend),");
    });

    it("no longer count flat as a rise", () => {
        expect(cards).not.toContain("trendMap");
        expect(cards).not.toContain('=== "down" ? "negative" : "positive"');
    });

    it("Top Performer shows no change figure", () => {
        const top = between(cards, "title: text.topPerformer", "subtitle:");
        expect(top).not.toMatch(/\btrend\w*:/);
        expect(cards).not.toContain("trendNumber: '0%'");
    });
});
