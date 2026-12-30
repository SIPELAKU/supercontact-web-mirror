import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { holdsAnyExactly } from "@/lib/utils/permissionMatch";
import { QA_REVIEW_PERMISSIONS, QA_VIEW_PERMISSIONS } from "./qa/qaShared";
import { SUPPORT_ANALYTICS_PERMISSIONS, SUPPORT_ANALYTICS_TABS } from "@/lib/config/supportAnalyticsTabs";

// Support pages show a tab or button only to a role the API lets through.
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const HOOK = read("lib/hooks/usePermission.ts");
const ANALYTICS = read("components/support/analytics/SupportAnalyticsClient.tsx");
const QA = read("components/support/qa/QaClient.tsx");
const QA_DETAIL = read("components/support/qa/QaReviewDetailDialog.tsx");
const SIDEBAR = read("components/layout/Sidebar.tsx");
const NAV = read("lib/config/sidebarNav.ts");

const between = (code: string, start: string, end: string) => {
    const from = code.indexOf(start);
    expect(from).toBeGreaterThan(-1);
    return code.slice(from, code.indexOf(end, from + start.length));
};

describe("Support Analytics tabs follow the API's own checks", () => {
    const gate = (tab: string) => SUPPORT_ANALYTICS_TABS.find((entry) => entry.value === tab)!.permission;

    it("the Tickets tab needs tickets:reports:view, the old flat tickets is gone", () => {
        expect(gate("tickets")).toEqual(["tickets:reports:view"]);
        expect(SUPPORT_ANALYTICS_TABS.flatMap((tab) => tab.permission)).not.toContain("tickets");
    });

    it("tabs are checked exactly, without the tickets fallback of can()", () => {
        expect(ANALYTICS).toContain("const { canExactly } = usePermission();");
        expect(ANALYTICS).toContain("SUPPORT_ANALYTICS_TABS.filter((tab) => canExactly(tab.permission))");
        expect(ANALYTICS).not.toMatch(/\bcan\(tab\.permission\)/);
        // One list of gates, shared with the sidebar - no copy left in the page.
        expect(ANALYTICS).not.toContain("const TAB_DEFS");
    });

    it("the hook's exact check uses the account's permissions as they are", () => {
        expect(HOOK).toContain("const { hasPermission, permissions } = useAuth();");
        expect(HOOK).toContain("const canExactly = (perm: string | string[]): boolean => holdsAnyExactly(permissions, perm);");
        expect(HOOK).toContain("return { can, canExactly };");
    });

    it("a tickets-only role sees neither the Tickets nor the Agents tab", () => {
        expect(gate("agents")).toContain("tickets:reports:view");
        expect(gate("agents")).not.toContain("tickets");
        expect(holdsAnyExactly(["tickets"], gate("tickets"))).toBe(false);
        expect(holdsAnyExactly(["tickets"], gate("agents"))).toBe(false);
    });
});

describe("the sidebar's Support › Analytics entry", () => {
    it("asks for any one of the tabs' permissions", () => {
        const all = Array.from(new Set(SUPPORT_ANALYTICS_TABS.flatMap((tab) => tab.permission)));
        expect([...SUPPORT_ANALYTICS_PERMISSIONS].sort()).toEqual(all.sort());
        expect(NAV).toContain(
            '{ name: "Analytics", path: "/support/analytics", permission: SUPPORT_ANALYTICS_PERMISSIONS, exactPermission: true },'
        );
    });

    it("is checked exactly, the way the page checks its tabs", () => {
        expect(SIDEBAR).toContain("const { can, canExactly } = usePermission();");
        expect(SIDEBAR).toContain("child.exactPermission ? canExactly(child.permission) : can(child.permission)");
    });

    it("is hidden for a tickets-only role, which the page would only tell it has no access", () => {
        expect(holdsAnyExactly(["tickets"], SUPPORT_ANALYTICS_PERMISSIONS)).toBe(false);
        expect(holdsAnyExactly(["tickets", "tickets:read:my", "tickets:read:team"], SUPPORT_ANALYTICS_PERMISSIONS)).toBe(false);
    });

    it("is shown for every role that can open at least one tab", () => {
        for (const tab of SUPPORT_ANALYTICS_TABS) {
            for (const permission of tab.permission) {
                expect(holdsAnyExactly([permission], SUPPORT_ANALYTICS_PERMISSIONS)).toBe(true);
            }
        }
        // Left out before: CSAT-only and omnichannel:setup roles had a tab but no entry.
        expect(SUPPORT_ANALYTICS_PERMISSIONS).toContain("support:csat:view");
        expect(SUPPORT_ANALYTICS_PERMISSIONS).toContain("omnichannel:setup");
    });

    it("other entries keep the old check", () => {
        expect(NAV).toContain('{ name: "Tickets", path: "/support/tickets", permission: ["tickets:read:my", "tickets:read:team", "tickets"] },');
        expect(NAV.match(/exactPermission: true/g)).toHaveLength(1);
    });
});

describe("QA: a manager may write reviews too", () => {
    it("review needs support:qa:review or support:qa:manage", () => {
        expect(QA_REVIEW_PERMISSIONS).toEqual(["support:qa:review", "support:qa:manage"]);
    });

    it("reading needs any QA grant", () => {
        expect(QA_VIEW_PERMISSIONS).toEqual(["support:qa:view", "support:qa:review", "support:qa:manage"]);
    });

    it("the New review button follows the review list", () => {
        expect(QA).toContain("const canView = can(QA_VIEW_PERMISSIONS);");
        expect(QA).toContain("const canReview = can(QA_REVIEW_PERMISSIONS);");
        expect(QA).not.toContain('can("support:qa:review")');
    });

    it("the review window lets a manager score a draft and publish", () => {
        expect(QA_DETAIL).toContain("const canReview = can(QA_REVIEW_PERMISSIONS);");
        expect(QA_DETAIL).not.toContain('can("support:qa:review")');
    });
});
