import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

// Companies â€º Discover: a new filter starts again at page 1, only the newest
// search fills the table, and "All rows" exports every page of the search
// from stored data (never a new outside search).
const fetchWithTimeout = vi.fn();
vi.mock("@/lib/api/api-client", () => ({ fetchWithTimeout: (...args: unknown[]) => fetchWithTimeout(...args) }));

import { searchCompanyIntelligence } from "@/lib/api/company-intelligence";

const PAGE = readFileSync("components/data-intelligence/companies/CompaniesWorkspaceClient.tsx", "utf8").replace(/\r\n/g, "\n");

const between = (code: string, start: string, end: string) => {
    const from = code.indexOf(start);
    expect(from).toBeGreaterThan(-1);
    const to = code.indexOf(end, from + start.length);
    expect(to).toBeGreaterThan(-1);
    return code.slice(from, to);
};
const DISCOVER_TABLE = between(PAGE, 'tableId="companies-discover"', "/>\n                    </div>");
const FETCH = between(PAGE, "const fetchDiscover = useCallback(async () => {", "}, [filterCriteria, discoverTableState, getToken]);");
const EXPORT = between(PAGE, "const handleDiscoverExport = async", "\n    };\n");

describe("a new Discover filter", () => {
    it("takes the table back to page 1, like the Saved tab", () => {
        expect(DISCOVER_TABLE).toContain("resetPageKey={JSON.stringify(filterCriteriaToPayload(filterCriteria))}");
        expect(between(PAGE, 'tableId="companies-saved"', "onExportRequest")).toContain("resetPageKey={JSON.stringify([");
    });

    it("the key holds every filter the search sends, so no filter is left out", () => {
        expect(FETCH).toContain("filterCriteriaToPayload(filterCriteria, {");
    });
});

describe("only the newest search fills the table", () => {
    it("numbers each search", () => {
        expect(PAGE).toContain("const discoverRequestRef = useRef(0);");
        expect(FETCH).toContain("const request = ++discoverRequestRef.current;");
    });

    it("drops an older answer, rows and error alike", () => {
        expect(FETCH).toMatch(
            /await searchCompanyIntelligence\(token, payload\);\s*if \(request !== discoverRequestRef\.current\) return;\s*setDiscoverCompanies\(response\.results\);/
        );
        expect(FETCH).toMatch(/\} catch \(err: any\) \{\s*if \(request !== discoverRequestRef\.current\) return;/);
        expect(FETCH).toContain("if (request === discoverRequestRef.current) setIsDiscoverLoading(false);");
    });
});

describe("Discover export, All rows", () => {
    it("is wired to the table", () => {
        expect(DISCOVER_TABLE).toContain("onExportRequest={handleDiscoverExport}");
    });

    it("walks every page of the current search with the shared helper, 100 a page (the API's most)", () => {
        expect(EXPORT).toContain("return exportAllPages<CompanyIntelligenceItem>(");
        expect(EXPORT).toMatch(/onProgress,\s*100\s*\)/);
        expect(EXPORT).toContain('q: discoverTableState.globalFilter || "",');
        expect(EXPORT).toContain("filterCriteriaToPayload(filterCriteria, {");
    });

    it("reads stored data only", () => {
        expect(EXPORT).toContain("searchCompanyIntelligence(token, payload, { storedOnly: true })");
    });

    it("lets a failure through, so the export window says it failed", () => {
        expect(EXPORT).not.toContain("catch");
    });
});

describe("searchCompanyIntelligence", () => {
    afterEach(() => {
        fetchWithTimeout.mockReset();
    });
    const answer = { status: 200, ok: true, json: async () => ({ success: true, data: { results: [], total: 0, limit: 100 } }) };

    it("asks for stored data only when told to", async () => {
        fetchWithTimeout.mockResolvedValue(answer);
        await searchCompanyIntelligence("token", { industries: [], locations: [], financial_status: [], limit: 100, page: 2 } as any, { storedOnly: true });
        expect(String(fetchWithTimeout.mock.calls[0][0])).toMatch(/\/company-intelligence\/search\?db_only=true$/);
    });

    it("searches as before otherwise", async () => {
        fetchWithTimeout.mockResolvedValue(answer);
        await searchCompanyIntelligence("token", { industries: [], locations: [], financial_status: [], limit: 20 } as any);
        expect(String(fetchWithTimeout.mock.calls[0][0])).toMatch(/\/company-intelligence\/search$/);
    });
});
