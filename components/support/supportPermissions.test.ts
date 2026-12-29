import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { holdsAnyExactly } from "@/lib/utils/permissionMatch";
import { QA_REVIEW_PERMISSIONS, QA_VIEW_PERMISSIONS } from "./qa/qaShared";

// Support pages show a tab or button only to a role the API lets through.
const read = (path: string) => readFileSync(path, "utf8");
const HOOK = read("lib/hooks/usePermission.ts");
const ANALYTICS = read("components/support/analytics/SupportAnalyticsClient.tsx");
const QA = read("components/support/qa/QaClient.tsx");
const QA_DETAIL = read("components/support/qa/QaReviewDetailDialog.tsx");

const between = (code: string, start: string, end: string) => {
    const from = code.indexOf(start);
    expect(from).toBeGreaterThan(-1);
    return code.slice(from, code.indexOf(end, from + start.length));
};

describe("Support Analytics tabs follow the API's own checks", () => {
    const tabs = between(ANALYTICS, "const TAB_DEFS", "];");

    it("the Tickets tab needs tickets:reports:view, the old flat tickets is gone", () => {
        expect(tabs).toContain('{ value: "tickets", permission: ["tickets:reports:view"] }');
        expect(tabs).not.toMatch(/"tickets"\s*]/);
    });

    it("tabs are checked exactly, without the tickets fallback of can()", () => {
        expect(ANALYTICS).toContain("const { canExactly } = usePermission();");
        expect(ANALYTICS).toContain("TAB_DEFS.filter((tab) => canExactly(tab.permission))");
        expect(ANALYTICS).not.toMatch(/\bcan\(tab\.permission\)/);
    });

    it("the hook's exact check uses the account's permissions as they are", () => {
        expect(HOOK).toContain("const { hasPermission, permissions } = useAuth();");
        expect(HOOK).toContain("const canExactly = (perm: string | string[]): boolean => holdsAnyExactly(permissions, perm);");
        expect(HOOK).toContain("return { can, canExactly };");
    });

    it("a tickets-only role sees neither the Tickets nor the Agents tab", () => {
        const agents = between(ANALYTICS, 'value: "agents"', "}");
        expect(agents).toContain('"tickets:reports:view"');
        expect(agents).not.toMatch(/"tickets"[,\s\]]/);
        expect(holdsAnyExactly(["tickets"], ["tickets:reports:view"])).toBe(false);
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
