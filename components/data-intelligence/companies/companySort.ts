import type { SuperTableState } from "@/components/ui/super-table";

// Companies: the API sorts each tab itself (the table's own sorting is manual).
// The table's column ids are the API's sort_by values.

/** Columns the API sorts Saved and a list's members by. */
export const SAVED_SORT_COLUMNS = ["name", "industry", "location", "employee_count", "status", "source"] as const;

/** Discover sorts by Confidence too; Saved and Lists have no such sort. */
export const DISCOVER_SORT_COLUMNS = [...SAVED_SORT_COLUMNS, "confidence_tier"] as const;

export interface CompanySortParams {
  sort_by?: string;
  sort_order?: "asc" | "desc";
}

/**
 * The sort to send for the table's sorting: its first column, when the API
 * sorts by it. No sort sends nothing, so the API keeps its own order (best
 * match first on Discover, newest first on Saved and Lists).
 */
export function companySortParams(
  sorting: SuperTableState["sorting"] | undefined,
  allowed: readonly string[],
): CompanySortParams {
  const first = sorting?.[0];
  if (!first || !allowed.includes(first.id)) return {};
  return { sort_by: first.id, sort_order: first.desc ? "desc" : "asc" };
}

/** Same sort: the table reports its state often, this stops a needless reload. */
export function sameCompanySort(a: CompanySortParams, b: CompanySortParams): boolean {
  return a.sort_by === b.sort_by && a.sort_order === b.sort_order;
}
