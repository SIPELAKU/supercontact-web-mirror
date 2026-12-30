import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchSuppressionEntries } from "@/lib/api/compliance";
import { suppressionEntriesKey } from "@/lib/hooks/useCompliance";
import { en } from "@/lib/constants/i18n/en";
import { id } from "@/lib/constants/i18n/id";
import {
  INITIAL_SUPPRESSION_PARAMS,
  sameSuppressionParams,
  suppressionParamsFrom,
} from "@/components/data-intelligence/compliance/suppressionParams";

// Data Intelligence > Compliance > Suppression List. The page used to load the
// API's first page only (20 newest) and search and filter those rows in the
// browser: an older entry could not be found. Now the table's batch, search
// (the API looks in the reason only: the values are hashed) and Type go to the
// API, and the list starts again at batch 1 whenever they change.
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const PAGE = read("app/(app)/data-intelligence/compliance/suppression/page.tsx");
const HOOKS = read("lib/hooks/useCompliance.ts");

const state = (over: { pageIndex?: number; pageSize?: number; globalFilter?: string; filters?: Record<string, unknown> } = {}) => ({
  pagination: { pageIndex: over.pageIndex ?? 0, pageSize: over.pageSize ?? 25 },
  globalFilter: over.globalFilter ?? "",
  filters: (over.filters ?? {}) as never,
});

describe("the request for what the table shows", () => {
  it("is the table's batch and batch size", () => {
    expect(suppressionParamsFrom(state({ pageIndex: 2, pageSize: 50 }))).toMatchObject({ page: 3, limit: 50 });
  });

  it("carries the search without the spaces around it, at most 200 characters", () => {
    expect(suppressionParamsFrom(state({ globalFilter: "  spam  " })).search).toBe("spam");
    expect(suppressionParamsFrom(state({ globalFilter: "x".repeat(250) })).search).toHaveLength(200);
  });

  it("carries the Type only when it is one the API knows", () => {
    expect(suppressionParamsFrom(state({ filters: { entry_type: "domain" } })).entry_type).toBe("domain");
    expect(suppressionParamsFrom(state({ filters: { entry_type: "" } })).entry_type).toBeUndefined();
    expect(suppressionParamsFrom(state({ filters: { entry_type: "fax" } })).entry_type).toBeUndefined();
    expect(suppressionParamsFrom(state()).entry_type).toBeUndefined();
  });

  it("is the same request when nothing changed, a new one when anything did", () => {
    const base = suppressionParamsFrom(state());
    expect(sameSuppressionParams(base, { ...base })).toBe(true);
    for (const change of [{ page: 2 }, { limit: 50 }, { search: "spam" }, { entry_type: "email" as const }]) {
      expect(sameSuppressionParams(base, { ...base, ...change })).toBe(false);
    }
  });

  it("starts at batch 1 with nothing searched", () => {
    expect(INITIAL_SUPPRESSION_PARAMS).toEqual({ page: 1, limit: 25, search: "", entry_type: undefined });
  });

  it("is cached per batch, search and Type", () => {
    const base = INITIAL_SUPPRESSION_PARAMS;
    const keys = [base, { ...base, page: 2 }, { ...base, search: "spam" }, { ...base, entry_type: "phone" as const }].map((p) =>
      JSON.stringify(suppressionEntriesKey(p)),
    );
    expect(new Set(keys).size).toBe(4);
    expect(suppressionEntriesKey(base)[0]).toBe("suppression-entries");
  });
});

describe("the API call", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const call = async (params: Parameters<typeof fetchSuppressionEntries>[1]) => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ success: true, data: { meta: { total: 0, page: 1, limit: 25 }, data: [] } })));
    vi.stubGlobal("fetch", fetchMock);
    await fetchSuppressionEntries("token", params);
    return String((fetchMock.mock.calls[0] as unknown[])[0]);
  };

  it("sends the search and the Type", async () => {
    const url = await call({ page: 2, limit: 25, search: "berhenti langganan", entry_type: "email" });
    expect(url).toContain("/compliance/suppression?");
    const query = new URLSearchParams(url.split("?")[1]);
    expect(Object.fromEntries(query)).toEqual({ page: "2", limit: "25", search: "berhenti langganan", entry_type: "email" });
  });

  it("leaves them out when empty", async () => {
    const query = new URLSearchParams((await call({ page: 1, limit: 25, search: "" })).split("?")[1]);
    expect(query.has("search")).toBe(false);
    expect(query.has("entry_type")).toBe(false);
  });
});

describe("the page", () => {
  it("lets the API page, search and filter, and shows its total", () => {
    for (const prop of ["rowCount={response?.meta?.total}", "manualPagination", "manualFiltering", "onStateChange={handleStateChange}"]) {
      expect(PAGE).toContain(prop);
    }
    expect(PAGE).toContain("const next = suppressionParamsFrom(state);");
    expect(PAGE).toContain("setParams((prev) => (sameSuppressionParams(prev, next) ? prev : next));");
    expect(PAGE).toContain("useSuppressionEntries(params)");
  });

  it("offers no sorting: the API always lists the newest first", () => {
    expect(PAGE).toContain("sorting: false,");
    expect(PAGE).not.toContain("initialState={{ sorting");
  });

  it("starts the list again from batch 1 after adding or removing an entry", () => {
    expect(PAGE).toContain("firstBatchKey: suppressionEntriesKey({ ...params, page: 1 }),");
    expect(PAGE).toContain("restartKey={listRefresh.restartKey}");
    expect(PAGE).toContain("isLoading={isLoading || listRefresh.isRefreshing}");
    expect(PAGE).toMatch(/onConfirm: \(\) =>\n\s+listRefresh\.run\(async \(\) => \{\n\s+try \{\n\s+await deleteEntry\.mutateAsync\(id\);/);
    expect(PAGE).toMatch(/notify\.success\(text\.removed, \{ description: text\.removedDescription \}\);\n\s+await listRefresh\.refresh\(\);/);
    expect(PAGE).toContain("onSaved={() => void listRefresh.refreshAfterSave()}");
    expect(read("components/data-intelligence/compliance/AddSuppressionEntryModal.tsx")).toMatch(/onSaved\?\.\(\);\n\s+onClose\(\);/);
    // The writes do not refetch the list as well (a second, wasted request).
    expect(HOOKS.match(/onSuccess: \(\) => markListsStale\(queryClient, \["suppression-entries"\]\)/g)).toHaveLength(2);
  });

  it("says when nothing matches, rather than that the list is empty", () => {
    expect(PAGE).toMatch(/hasActiveFilters \|\| hasSearch \? \(\n\s+<EmptyState icon=\{ShieldOff\} title=\{text\.noMatch\}/);
  });
});

describe("the texts", () => {
  it("say the search looks at the reason", () => {
    expect(id.compliance.suppression.search).toBe("Cari alasan");
    expect(en.compliance.suppression.search).toBe("Search by reason");
    expect(id.compliance.suppression.noMatchDescription).toContain(id.compliance.suppression.reason);
    expect(en.compliance.suppression.noMatchDescription).toContain(en.compliance.suppression.reason);
  });
});
