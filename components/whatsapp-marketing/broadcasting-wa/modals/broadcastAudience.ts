// components/whatsapp-marketing/broadcasting-wa/modals/broadcastAudience.ts
//
// Pure helpers behind the recipient, group and template pickers of the
// broadcast Create/Edit windows.
//
// The pickers search on the server (`search`, after a typing pause) instead of
// filtering one page loaded up front, and the Edit window loads every chosen
// recipient instead of matching them to that page: before this, recipients
// outside the first 1,000 could not be found, and Edit silently dropped them.

import { firstItems } from "@/lib/utils/namedItems";

/** Search results per request in the recipient and group pickers. */
export const PICKER_PAGE_SIZE = 50;
/** Templates per request: the API's limit for that list. */
export const TEMPLATE_PAGE_SIZE = 100;
/** Page size when loading a draft's chosen recipients: the API's maximum. */
export const CHOSEN_PAGE_SIZE = 1000;
/** Typing pause before a picker searches. */
export const PICKER_SEARCH_DELAY = 400;
/** Chips shown in a picker before "+N more". */
export const CHIP_LIMIT = 20;

/**
 * Every row of a paged list, one page after another. The API asks for this
 * over `is_limit=false` when a list can hold thousands of rows.
 */
export async function loadAllPages<T>(
  fetchPage: (page: number) => Promise<{ items: T[]; totalPages: number }>
): Promise<T[]> {
  const all: T[] = [];
  for (let page = 1; ; page += 1) {
    const { items, totalPages } = await fetchPage(page);
    all.push(...items);
    if (page >= totalPages || items.length === 0) return all;
  }
}

/**
 * A multiple picker's options: the search results, plus the chosen rows that
 * are not among them. MUI expects every chosen value among the options; the
 * extra rows are never listed (see `onlyResults`), only shown as chips.
 */
export function pickerOptions<T extends { id: string }>(results: T[], chosen: T[]): T[] {
  const inResults = new Set(results.map((row) => row.id));
  return [...results, ...chosen.filter((row) => !inResults.has(row.id))];
}

/** The picker's `filterOptions`: list the search results only. */
export function onlyResults<T extends { id: string }>(results: T[]) {
  const inResults = new Set(results.map((row) => row.id));
  return (options: T[]) => options.filter((row) => inResults.has(row.id));
}

/** The chips a picker shows: the first `max`, and how many more are chosen. */
export function visibleChips<T>(chosen: T[], max = CHIP_LIMIT): { shown: T[]; hidden: number } {
  const { shown, hidden } = firstItems(chosen, max);
  return { shown, hidden: hidden.length };
}
