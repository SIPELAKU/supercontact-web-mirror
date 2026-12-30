import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import CardStatistik from "@/components/ui/card-stat";
import { statTrend, statTrendLowerIsBetter } from "@/lib/utils/statTrend";

// Support â€º Analytics (Percakapan, CSAT) and the Ticket Dashboard: a card with
// nothing to compare shows no change at all (it used to show a green "(+-)"),
// and a 0% change is no change, not a rise.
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

    it("total and SLA: up is good, flat is no change", () => {
        expect(TICKETS).toContain('import { statTrend, statTrendLowerIsBetter } from "@/lib/utils/statTrend";');
        expect(cardOf(TICKETS, "text.total")).toContain("trend: statTrend(summary?.total_tickets_growth.trend),");
        expect(cardOf(TICKETS, "text.slaCompliance")).toContain("trend: statTrend(summary?.sla_compliance_growth.trend),");
    });

    it("average resolution: less is better, flat is no change", () => {
        expect(cardOf(TICKETS, "text.avgResolution")).toContain(
            "trend: statTrendLowerIsBetter(summary?.avg_resolution_growth.trend),"
        );
    });

    it("no card counts flat as a rise any more", () => {
        expect(cardsOf(TICKETS)).not.toContain('? "negative" : "positive"');
    });
});

describe("statTrendLowerIsBetter", () => {
    it("a rise is bad, a fall is good", () => {
        expect(statTrendLowerIsBetter("up")).toBe("negative");
        expect(statTrendLowerIsBetter("down")).toBe("positive");
    });

    it("flat or unknown is no change", () => {
        expect(statTrendLowerIsBetter("flat")).toBe("neutral");
        expect(statTrendLowerIsBetter(undefined)).toBe("neutral");
        expect(statTrendLowerIsBetter(null)).toBe("neutral");
    });

    it("is the opposite of statTrend except for no change", () => {
        expect(statTrend("up")).toBe("positive");
        expect(statTrend("down")).toBe("negative");
        expect(statTrend("flat")).toBe(statTrendLowerIsBetter("flat"));
    });
});
