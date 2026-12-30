import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DISCOVER_SORT_COLUMNS,
  SAVED_SORT_COLUMNS,
  companySortParams,
  sameCompanySort,
} from "./companySort";
import { withSorting } from "@/components/data-intelligence/company-table/CompanyTable";
import { getMyTargetCompanies, searchCompanyIntelligence } from "@/lib/api/company-intelligence";
import { fetchCompanyListMembers } from "@/lib/api/company-lists";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8").replace(/\r\n/g, "\n");
const PAGE = read("components/data-intelligence/companies/CompaniesWorkspaceClient.tsx");
const TABLE = read("components/data-intelligence/company-table/CompanyTable.tsx");
const HOOK = read("lib/hooks/useCompanyLists.ts");

describe("the sort sent to the API", () => {
  it("sends nothing without a sort, so the API keeps its own order", () => {
    expect(companySortParams([], SAVED_SORT_COLUMNS)).toEqual({});
    expect(companySortParams(undefined, SAVED_SORT_COLUMNS)).toEqual({});
  });

  it("sends the column and A→Z / Z→A", () => {
    expect(companySortParams([{ id: "name", desc: false }], SAVED_SORT_COLUMNS)).toEqual({
      sort_by: "name",
      sort_order: "asc",
    });
    expect(companySortParams([{ id: "employee_count", desc: true }], SAVED_SORT_COLUMNS)).toEqual({
      sort_by: "employee_count",
      sort_order: "desc",
    });
  });

  it("sends only the first column when several are sorted", () => {
    expect(
      companySortParams(
        [
          { id: "industry", desc: true },
          { id: "name", desc: false },
        ],
        SAVED_SORT_COLUMNS,
      ),
    ).toEqual({ sort_by: "industry", sort_order: "desc" });
  });

  it("Confidence sorts on Discover only: Saved and Lists have no such sort", () => {
    const tier = [{ id: "confidence_tier", desc: false }];
    expect(companySortParams(tier, DISCOVER_SORT_COLUMNS)).toEqual({ sort_by: "confidence_tier", sort_order: "asc" });
    expect(companySortParams(tier, SAVED_SORT_COLUMNS)).toEqual({});
  });

  it("a column the API cannot sort by (an old address) sends nothing", () => {
    expect(companySortParams([{ id: "domain", desc: false }], DISCOVER_SORT_COLUMNS)).toEqual({});
  });

  it("the column lists match what the API accepts", () => {
    expect([...SAVED_SORT_COLUMNS].sort()).toEqual(["employee_count", "industry", "location", "name", "source", "status"]);
    expect([...DISCOVER_SORT_COLUMNS].sort()).toEqual([...SAVED_SORT_COLUMNS, "confidence_tier"].sort());
  });

  it("same sort or not", () => {
    expect(sameCompanySort({}, {})).toBe(true);
    expect(sameCompanySort({ sort_by: "name", sort_order: "asc" }, { sort_by: "name", sort_order: "asc" })).toBe(true);
    expect(sameCompanySort({ sort_by: "name", sort_order: "asc" }, { sort_by: "name", sort_order: "desc" })).toBe(false);
    expect(sameCompanySort({ sort_by: "name", sort_order: "asc" }, { sort_by: "industry", sort_order: "asc" })).toBe(false);
    expect(sameCompanySort({}, { sort_by: "name", sort_order: "asc" })).toBe(false);
  });
});

describe("the table offers a sort only where the API sorts", () => {
  const defs = [
    { accessorKey: "name" },
    { accessorKey: "industry" },
    { id: "confidence_tier" },
    { id: "domain" },
  ] as Parameters<typeof withSorting>[1];

  it("by column id or field name", () => {
    const out = withSorting(SAVED_SORT_COLUMNS, defs);
    expect(out.map((d) => d.enableSorting)).toEqual([true, true, false, false]);
    expect(withSorting(DISCOVER_SORT_COLUMNS, defs).map((d) => d.enableSorting)).toEqual([true, true, true, false]);
  });

  it("no columns given: nothing offers a sort", () => {
    expect(withSorting([], defs).every((d) => d.enableSorting === false)).toBe(true);
  });

  it("keeps the rest of each column as it was", () => {
    expect(withSorting(SAVED_SORT_COLUMNS, defs)[0]).toEqual({ accessorKey: "name", enableSorting: true });
  });

  it("every sortable column is a real column of the table", () => {
    for (const col of DISCOVER_SORT_COLUMNS) {
      expect(TABLE.includes(`accessorKey: "${col}"`) || TABLE.includes(`id: "${col}"`)).toBe(true);
    }
  });

  it("the table applies it, and redraws when the list changes", () => {
    expect(TABLE).toContain("() => withSorting(sortableColumns, [");
    expect(TABLE).toContain("[enableColumnFilters, text, confidence, sources, locale, sortableColumns]");
    expect(TABLE).toMatch(/sortableColumns = NO_SORT,/);
  });
});

describe("the API calls carry the sort", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const stub = (data: unknown) => {
    const fetchMock = vi.fn(async (..._args: unknown[]) => new Response(JSON.stringify({ success: true, data })));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  };
  const urlOf = (mock: ReturnType<typeof stub>) => new URL(String(mock.mock.calls[0][0]), "http://x");

  it("Saved: sort_by and sort_order in the address", async () => {
    const mock = stub({ data: [], meta: { total: 0 } });
    await getMyTargetCompanies("t", { page: 1, limit: 10, sort_by: "location", sort_order: "desc" });
    const url = urlOf(mock);
    expect(url.searchParams.get("sort_by")).toBe("location");
    expect(url.searchParams.get("sort_order")).toBe("desc");
  });

  it("Saved: nothing about sort without one", async () => {
    const mock = stub({ data: [], meta: { total: 0 } });
    await getMyTargetCompanies("t", { page: 1, limit: 10 });
    const url = urlOf(mock);
    expect(url.searchParams.has("sort_by")).toBe(false);
    expect(url.searchParams.has("sort_order")).toBe(false);
  });

  it("a list's members: sort_by and sort_order in the address", async () => {
    const mock = stub({ data: [], meta: { total: 0 } });
    await fetchCompanyListMembers("t", "list-1", { limit: 100, sort_by: "name", sort_order: "asc" });
    const url = urlOf(mock);
    expect(url.pathname).toContain("/company-lists/list-1/members");
    expect(url.searchParams.get("sort_by")).toBe("name");
    expect(url.searchParams.get("sort_order")).toBe("asc");
    expect(url.searchParams.get("limit")).toBe("100");
  });

  it("a list's members: nothing about sort without one", async () => {
    const mock = stub({ data: [], meta: { total: 0 } });
    await fetchCompanyListMembers("t", "list-1", { limit: 100 });
    const url = urlOf(mock);
    expect(url.searchParams.has("sort_by")).toBe(false);
    expect(url.searchParams.has("sort_order")).toBe(false);
  });

  it("Discover: sort_by and sort_order in the search body", async () => {
    const mock = stub({ results: [], total: 0 });
    await searchCompanyIntelligence("t", {
      industries: [],
      locations: [],
      financial_status: [],
      limit: 20,
      page: 1,
      sort_by: "confidence_tier",
      sort_order: "desc",
    });
    const body = JSON.parse(String((mock.mock.calls[0][1] as RequestInit).body));
    expect(body.sort_by).toBe("confidence_tier");
    expect(body.sort_order).toBe("desc");
  });

  it("a different sort of the same list is a different cached answer", () => {
    expect(HOOK).toContain(
      'queryKey: ["company-list-members", id, params?.page, params?.limit, params?.sort_by ?? "", params?.sort_order ?? ""],',
    );
  });
});

describe("the Companies page sorts each tab", () => {
  it("Discover: the search and its export both send the sort", () => {
    expect(PAGE.match(/\.\.\.discoverTableState\.sort,/g)?.length).toBe(2);
    expect(PAGE).toContain("sort: companySortParams(s.sorting, DISCOVER_SORT_COLUMNS),");
    expect(PAGE).toContain("sortableColumns={DISCOVER_SORT_COLUMNS}");
  });

  it("Saved: the list and its export both send the sort", () => {
    expect(PAGE.match(/\.\.\.savedTableState\.sort,/g)?.length).toBe(2);
    expect(PAGE).toContain("sort: companySortParams(s.sorting, SAVED_SORT_COLUMNS),");
  });

  it("Lists: the members are loaded with the list's sort", () => {
    expect(PAGE).toMatch(/useCompanyListMembers\([^;]*limit: 100,\s*\.\.\.listSort,\s*\}\);/);
    expect(PAGE).toContain("const next = companySortParams(s.sorting, SAVED_SORT_COLUMNS);");
    // The table reports its state often: the same sort must not reload.
    expect(PAGE).toContain("setListSort((prev) => (sameCompanySort(prev, next) ? prev : next));");
  });

  it("Saved and Lists offer the Saved columns", () => {
    expect(PAGE.match(/sortableColumns=\{SAVED_SORT_COLUMNS\}/g)?.length).toBe(2);
  });

  it("the sort starts empty: the API's own order first", () => {
    expect(PAGE.match(/globalFilter: "",\n\s*sort: \{\},/g)?.length).toBe(2);
    expect(PAGE).toContain("useState<CompanySortParams>({});");
  });
});
