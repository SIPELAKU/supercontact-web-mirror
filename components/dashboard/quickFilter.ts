// components/dashboard/quickFilter.ts
//
// The Home dashboard and the Analytics dashboard both offer quick filters
// ("Last 30 days" / "This month") next to a date range picker. A whole picked
// range decides the dates instead, so no quick filter may stay highlighted
// then. With none highlighted, clicking one (even the last one) applies it and
// clears the range.

export function highlightedQuickFilter<T extends string>(
  quickFilter: T,
  dateFrom: Date | null,
  dateTo: Date | null,
): T | false {
  return dateFrom && dateTo ? false : quickFilter;
}
