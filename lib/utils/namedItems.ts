// Lists of named records shown in a small space (a table cell, chips in a
// field): the first few, then how many more.

export interface NamedItem {
  id: string;
  name: string;
}

/** The first `max` items, and the ones after them. */
export function firstItems<T>(items: readonly T[], max: number): { shown: T[]; hidden: T[] } {
  return { shown: items.slice(0, max), hidden: items.slice(max) };
}

/** Every name, for an export file: "Newsletter, VIP". Nothing for none. */
export function joinNames(items: readonly NamedItem[] | null | undefined): string {
  return (items ?? []).map((item) => item.name).join(", ");
}
