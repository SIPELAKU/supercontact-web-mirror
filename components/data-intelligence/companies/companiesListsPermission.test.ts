import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { holdsAnyExactly } from "@/lib/utils/permissionMatch";

// Companies: every list call asks for data_intelligence:lists. Without it the
// Lists tab, "Simpan sebagai Daftar", "Tambah ke Daftar" and "Buat Daftar" are
// not shown, and the page does not ask for the lists at all.
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const PAGE = read("components/data-intelligence/companies/CompaniesWorkspaceClient.tsx");
const HOOK = read("lib/hooks/useCompanyLists.ts");

const between = (code: string, start: string, end: string) => {
    const from = code.indexOf(start);
    expect(from).toBeGreaterThan(-1);
    const to = code.indexOf(end, from + start.length);
    expect(to).toBeGreaterThan(-1);
    return code.slice(from, to);
};
const DISCOVER = between(PAGE, '{activeTab === "discover" && (', '{activeTab === "saved" && (');
const SAVED = between(PAGE, '{activeTab === "saved" && (', '{activeTab === "lists" && canUseLists && (');

describe("lists need their own permission", () => {
    it("is the one the API asks for, checked as written", () => {
        expect(PAGE).toContain('const canUseLists = can("data_intelligence:lists");');
        expect(holdsAnyExactly(["companies"], "data_intelligence:lists")).toBe(false);
        expect(holdsAnyExactly(["companies:read"], "data_intelligence:lists")).toBe(false);
    });

    it("the Lists tab is there only with it", () => {
        expect(PAGE).toContain('const tabs: WorkspaceTab[] = canUseLists ? ["discover", "saved", "lists"] : ["discover", "saved"];');
        expect(PAGE).toContain("{tabs.map((tab) => (");
        expect(PAGE).toContain("value={tabs.includes(activeTab) ? activeTab : false}");
        expect(PAGE).toContain('{activeTab === "lists" && canUseLists && (');
    });

    it("Simpan sebagai Daftar on Discover only with it", () => {
        const gate = between(DISCOVER, "{canUseLists && (", "</AppButton>");
        expect(gate).toContain('openCreateList("dynamic")');
        expect(gate).toContain('data-tour="company-save-list"');
        expect(PAGE.split('openCreateList("dynamic")')).toHaveLength(2);
    });

    it("Tambah ke Daftar on Saved only with it; no bulk bar when neither button is allowed", () => {
        // Up to the table's own closing tag: a fragment's </> ends with "/>" too.
        const bulk = between(SAVED, "renderBulkActions={", "\n                        />");
        expect(bulk).toMatch(/canUseLists \|\| canManage\s*\?/);
        expect(between(bulk, "{canUseLists && (", ")}")).toContain("openAddSelectedToList");
        expect(bulk).toContain(": undefined");
    });

    it("Buat Daftar in the header only with it", () => {
        expect(PAGE).toMatch(/activeTab === "lists" && canUseLists \? \(\s*<AppButton[^]*?openCreateList\("static"\)/);
    });

    it("the list windows are not even there without it", () => {
        expect(PAGE).toMatch(/\{canUseLists && \(\s*<CreateListModal/);
        expect(PAGE).toContain("{canUseLists && selectedListId && (");
        expect(PAGE).toMatch(/\{canUseLists && \(\s*<AddSelectedToListModal/);
    });
});

describe("no list requests without the permission", () => {
    it("the lists query can be switched off, and is on by default", () => {
        expect(HOOK).toContain("options?: { enabled?: boolean }");
        expect(HOOK).toContain("enabled: !!token && (options?.enabled ?? true),");
    });

    it("the page switches it off without the permission", () => {
        expect(PAGE).toMatch(/useCompanyLists\(\s*\{ limit: 100 \},\s*\{ enabled: canUseLists \}\s*\)/);
        expect(PAGE).toMatch(
            /useCompanyListMembers\(activeTab === "lists" && canUseLists \? selectedListId : null, \{\s*limit: 100,\s*\.\.\.listSort,\s*\}\);/
        );
    });
});

describe("a link to the Lists tab without the permission", () => {
    it("opens Discover, but only once the profile is in", () => {
        const effect = between(PAGE, "useEffect(() => {\n        if (userProfile", "}, [userProfile, activeTab, canUseLists]);");
        expect(effect).toContain('if (userProfile && activeTab === "lists" && !canUseLists) setActiveTab("discover");');
        expect(PAGE).toContain("const { getToken, userProfile } = useAuth();");
    });
});
