import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Pages whose tabs each open a table that keeps its search and page in the
// address. The tab must be written straight into the address: with a router
// navigation the new table wrote the address it still saw first (the old tab,
// or none), so a reload opened the wrong tab.
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const PAGES: Record<string, { path: string; write: string }> = {
    "Mailing List detail": {
        path: "components/email-marketing/mailing-lists/MailingListDetailClient.tsx",
        write: 'window.history.replaceState(null, "", withTab(`/email-marketing/mailing-lists/${listId}`, searchParams, tab));',
    },
    "WA group detail": {
        path: "app/(app)/whatsapp-marketing/group-broadcasting/[id]/page.tsx",
        write: 'window.history.replaceState(null, "", withTab(`/whatsapp-marketing/group-broadcasting/${broadcastGroupId}`, searchParams, tab));',
    },
};

describe.each(Object.entries(PAGES))("%s tab in the address", (_, { path, write }) => {
    const page = read(path);
    const handler = page.slice(page.indexOf("const handleTabChange"), page.indexOf("};", page.indexOf("const handleTabChange")));

    it("is written straight into the address when the tab changes", () => {
        expect(handler).toContain(write);
        expect(handler).not.toContain("router.replace(");
    });

    it("keeps the table's own search and page next to the tab", () => {
        expect(page).toMatch(/function withTab\(pathname: string, current: URLSearchParams, tab: string\) \{\n\s+const params = new URLSearchParams\(current\.toString\(\)\);\n\s+params\.set\("tab", tab\);/);
    });

    it("is read back when the page opens", () => {
        expect(page).toMatch(/searchParams\.get\('tab'\)/);
    });

    it("has a tab whose table keeps its state in the address (the reason for the above)", () => {
        expect(page).toContain("urlSync: true");
    });
});
