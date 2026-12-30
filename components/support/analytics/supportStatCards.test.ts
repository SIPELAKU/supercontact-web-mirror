import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import CardStatistik from "@/components/ui/card-stat";
import { statTrend, statTrendTone } from "@/lib/utils/statTrend";

// Support › Analytics (Percakapan, CSAT) and the Ticket Dashboard: a card with
// nothing to compare shows no change at all (it used to show a green "(+-)"),
// a 0% change is no change, not a rise, and a longer resolution time is red
// but still signed "+" (it read "-12%").
vi.stubGlobal("React", React);

const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const CONVERSATIONS = read("components/support/analytics/ConversationsTab.tsx");
const CSAT = read("components/support/analytics/CsatTab.tsx");
const TICKETS = read("components/support/tickets/dashboard/TicketDashboardClient.tsx");

const between = (code: string, start: string, end: string) => {
    const from = code.indexOf(start);
    expect(from).toBeGreaterThan(-1);
    const to = code.indexOf(end, from + start.length);
    expect(to).toBeGreaterThan(-1);
    return code.slice(from, to);
};
const cardsOf = (code: string) => between(code, "const statCards: UserStatType[] = [", "\n    ];");
const cardOf = (code: string, title: string) => between(cardsOf(code), `title: ${title},`, "isLoading");

describe("Conversations and CSAT cards", () => {
    it.each([
        ["Conversations", CONVERSATIONS, 5],
        ["CSAT", CSAT, 4],
    ])("%s: no change figure on any card", (_, code, count) => {
        const cards = cardsOf(code);
        expect(cards.match(/\btitle: /g)).toHaveLength(count);
        expect(cards).not.toMatch(/\btrend\w*:/);
        expect(cards).not.toContain('"-"');
    });

    it("such a card shows no bracket, no sign, only its caption", () => {
        const html = renderToStaticMarkup(
            React.createElement(CardStatistik, { title: "Total", stats: 12, avatarIcon: () => null, subtitle: "dalam periode" })
        );
        expect(html).not.toMatch(/>\([^<]*\)</);
        expect(html).not.toContain("(+-)");
        expect(html).toContain("dalam periode");
    });
});

describe("Ticket Dashboard cards", () => {
    it("Open tickets: nothing to compare, so no change figure", () => {
        expect(cardOf(TICKETS, "text.open")).not.toMatch(/\btrend\w*:/);
    });

    it("every compared card reads the API's direction the same way", () => {
        expect(TICKETS).toContain('import { statTrend } from "@/lib/utils/statTrend";');
        expect(cardOf(TICKETS, "text.total")).toContain("trend: statTrend(summary?.total_tickets_growth.trend),");
        expect(cardOf(TICKETS, "text.slaCompliance")).toContain("trend: statTrend(summary?.sla_compliance_growth.trend),");
        expect(cardOf(TICKETS, "text.avgResolution")).toContain("trend: statTrend(summary?.avg_resolution_growth.trend),");
    });

    it("only the average resolution time is a figure where less is better", () => {
        expect(cardOf(TICKETS, "text.avgResolution")).toContain("lowerIsBetter: true,");
        expect(cardsOf(TICKETS).match(/lowerIsBetter/g)).toHaveLength(1);
    });

    it("no card counts flat as a rise any more", () => {
        expect(cardsOf(TICKETS)).not.toContain('? "negative" : "positive"');
    });
});

// MUI's default palette, which the card is drawn with here.
const RED = "#d32f2f";
const GREEN = "#2e7d32";

const changeOf = (props: { trend: "positive" | "negative" | "neutral"; lowerIsBetter?: boolean }) =>
    renderToStaticMarkup(
        React.createElement(CardStatistik, {
            title: "Rata-rata Waktu Penyelesaian",
            stats: "30 menit",
            avatarIcon: () => null,
            subtitle: "vs periode sebelumnya",
            trendNumber: "12%",
            ...props,
        })
    );

describe("a figure where less is better", () => {
    it("a rise keeps its + sign and is red", () => {
        const html = changeOf({ trend: "positive", lowerIsBetter: true });
        expect(html).toContain("(+12%)");
        expect(html).toContain(RED);
        expect(html).not.toContain(GREEN);
    });

    it("a fall keeps its - sign and is green", () => {
        const html = changeOf({ trend: "negative", lowerIsBetter: true });
        expect(html).toContain("(-12%)");
        expect(html).toContain(GREEN);
        expect(html).not.toContain(RED);
    });

    it("no change is grey and has no sign", () => {
        const html = changeOf({ trend: "neutral", lowerIsBetter: true });
        expect(html).toContain("(12%)");
        expect(html).not.toContain(RED);
        expect(html).not.toContain(GREEN);
    });

    it("other cards are unchanged: a rise is green, a fall red", () => {
        expect(changeOf({ trend: "positive" })).toContain(GREEN);
        expect(changeOf({ trend: "positive" })).toContain("(+12%)");
        expect(changeOf({ trend: "negative" })).toContain(RED);
        expect(changeOf({ trend: "negative" })).toContain("(-12%)");
    });
});

describe("statTrendTone", () => {
    it("a rise is good news, a fall bad news", () => {
        expect(statTrendTone("positive")).toBe("good");
        expect(statTrendTone("negative")).toBe("bad");
    });

    it("turns round where less is better", () => {
        expect(statTrendTone("positive", true)).toBe("bad");
        expect(statTrendTone("negative", true)).toBe("good");
    });

    it("no change is neither", () => {
        expect(statTrendTone("neutral")).toBe("none");
        expect(statTrendTone("neutral", true)).toBe("none");
        expect(statTrend("flat")).toBe("neutral");
    });
});
