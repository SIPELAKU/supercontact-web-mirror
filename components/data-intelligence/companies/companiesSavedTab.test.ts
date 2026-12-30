import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

// Companies:
// - the open tab stays in the address (?tab=saved), so a reload opens it
//   again; the table's own address sync wrote over it;
// - "All rows" of the Saved tab: a failure says the export failed (it said
//   "nothing to export"), with the shared helper and its progress.
const fetchWithTimeout = vi.fn();
vi.mock("@/lib/api/api-client", () => ({ fetchWithTimeout: (...args: unknown[]) => fetchWithTimeout(...args) }));

import { getMyTargetCompanies } from "@/lib/api/company-intelligence";

const PAGE = readFileSync("components/data-intelligence/companies/CompaniesWorkspaceClient.tsx", "utf8").replace(/\r\n/g, "\n");

const between = (code: string, start: string, end: string) => {
    const from = code.indexOf(start);
    expect(from).toBeGreaterThan(-1);
    const to = code.indexOf(end, from + start.length);
    expect(to).toBeGreaterThan(-1);
    return code.slice(from, to);
};
const ADDRESS = between(PAGE, 'params.set("tab", activeTab);', "}, [activeTab, filterCriteria]);");
const SAVED_EXPORT = between(PAGE, "const handleSavedExport = async", "\n    };\n");
const SAVED_TABLE = between(PAGE, 'tableId="companies-saved"', "/>\n                    </div>");

afterEach(() => {
    fetchWithTimeout.mockReset();
});

describe("the open tab in the address", () => {
    it("is written straight into the address, not by a router navigation", () => {
        expect(ADDRESS).toContain('window.history.replaceState(null, "", `/data-intelligence/companies?${params.toString()}`);');
        expect(ADDRESS).not.toContain("router.replace");
    });

    it("still holds the tab and the filters", () => {
        expect(ADDRESS).toContain('params.set("f", encodeURIComponent(JSON.stringify(filterCriteria)));');
    });

    it("is read back when the page opens", () => {
        expect(PAGE).toContain('(searchParams.get("tab") as WorkspaceTab) || "discover"');
    });
});

describe("Saved tab, export All rows", () => {
    it("is wired to the Saved table", () => {
        expect(SAVED_TABLE).toContain("onExportRequest={handleSavedExport}");
        expect(PAGE).not.toContain("handleExportRequest");
    });

    it("walks every page of the tab's search and filters, 100 a page (the API's most)", () => {
        expect(SAVED_EXPORT).toContain("return exportAllPages<CompanyIntelligenceItem>(");
        expect(SAVED_EXPORT).toContain("search: savedTableState.globalFilter || \"\",");
        expect(SAVED_EXPORT).toContain("sources: filterCriteria.sourcesSaved,");
        expect(SAVED_EXPORT).toMatch(/onProgress,\s*100\s*\);/);
    });

    it("lets a failure through instead of exporting nothing", () => {
        expect(SAVED_EXPORT).not.toContain("catch");
        expect(SAVED_EXPORT).not.toContain("return [];");
    });

    it("a refused page is an error", async () => {
        fetchWithTimeout.mockResolvedValueOnce({
            ok: false,
            status: 500,
            json: async () => ({ success: false, error: { message: "Database unavailable" } }),
        });
        await expect(getMyTargetCompanies("tok", { page: 2, limit: 100 })).rejects.toThrow("Database unavailable");
    });
});
