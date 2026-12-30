import type { SuperTableState } from "@/components/ui/super-table";
import type { SuppressionListParams } from "@/lib/hooks/useCompliance";
import type { SuppressionEntryType } from "@/lib/types/compliance";

// The Suppression List is paged, searched and filtered by the API: the table
// sends its batch, search and Type, and gets back that batch and the matching
// total. The batch size is the table's own (it reports it on mount).
export const INITIAL_SUPPRESSION_PARAMS: SuppressionListParams = { page: 1, limit: 25, search: "", entry_type: undefined };

/** The API refuses a longer search. */
export const SUPPRESSION_SEARCH_MAX = 200;

const ENTRY_TYPES: readonly SuppressionEntryType[] = ["email", "phone", "domain", "organization_id"];

/** The request for what the table shows now. */
export function suppressionParamsFrom(
  state: Pick<SuperTableState, "pagination" | "globalFilter" | "filters">,
): SuppressionListParams {
  const type = state.filters?.entry_type;
  return {
    page: state.pagination.pageIndex + 1,
    limit: state.pagination.pageSize,
    search: (state.globalFilter || "").trim().slice(0, SUPPRESSION_SEARCH_MAX),
    entry_type: ENTRY_TYPES.find((entryType) => entryType === type),
  };
}

/** Same request: the table reports its state on every render, this stops a loop. */
export function sameSuppressionParams(a: SuppressionListParams, b: SuppressionListParams): boolean {
  return a.page === b.page && a.limit === b.limit && a.search === b.search && a.entry_type === b.entry_type;
}
