// lib/utils/exportAllPages.ts
//
// "All rows" export of a server-side table: walk every page of the current
// query, one request after the other (the API asked for sequential requests),
// EXPORT_PAGE_SIZE rows each, and report progress to the export dialog.
import { EXPORT_MAX_PAGES, EXPORT_PAGE_SIZE } from "@/lib/constants/export";

export async function exportAllPages<T>(
  fetchPage: (page: number, limit: number) => Promise<{ items: T[]; total: number }>,
  onProgress?: (fetched: number, total: number) => void,
  // Smaller only for an API that allows fewer rows a page.
  pageSize: number = EXPORT_PAGE_SIZE
): Promise<T[]> {
  const rows: T[] = [];
  let page = 1;
  let lastPage = 1;
  do {
    const { items, total } = await fetchPage(page, pageSize);
    rows.push(...items);
    onProgress?.(rows.length, total);
    lastPage = Math.min(Math.ceil(total / pageSize) || 1, EXPORT_MAX_PAGES);
    // A short page means the end, even if `total` said more (rows deleted meanwhile).
    if (items.length < pageSize) break;
    page++;
  } while (page <= lastPage);
  return rows;
}
