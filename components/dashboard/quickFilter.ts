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

// The period the dashboard's figures are loaded for, as a key: a whole picked
// range first, otherwise the quick filter. null while a range is half picked:
// the figures keep what they show until the second date is picked.
export function cardPeriodKey(
  quickFilter: string,
  dateFrom: Date | null,
  dateTo: Date | null,
): string | null {
  if (dateFrom && dateTo) return `${localDay(dateFrom)}~${localDay(dateTo)}`;
  if (dateFrom || dateTo) return null;
  return quickFilter;
}

// The period to load now, or null when the figures shown already are for it.
// Clicking a quick filter while a range is picked changes the quick filter and
// clears the range in one go: one change of period, so one load.
export function periodToLoad(loaded: string, key: string | null): string | null {
  return key !== null && key !== loaded ? key : null;
}

function localDay(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
