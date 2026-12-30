import { describe, expect, it, vi } from "vitest";
import { exportAllPages } from "./exportAllPages";
import { EXPORT_PAGE_SIZE } from "@/lib/constants/export";

// "All rows" export: every page, one after the other, with progress.
const pages = (total: number, pageSize: number) =>
    vi.fn(async (page: number, limit: number) => {
        expect(limit).toBe(pageSize);
        const start = (page - 1) * limit;
        const count = Math.max(0, Math.min(limit, total - start));
        return { items: Array.from({ length: count }, (_, i) => start + i), total };
    });

describe("exportAllPages", () => {
    it("uses the shared page size by default", async () => {
        const fetchPage = pages(EXPORT_PAGE_SIZE + 1, EXPORT_PAGE_SIZE);
        const rows = await exportAllPages(fetchPage);
        expect(rows).toHaveLength(EXPORT_PAGE_SIZE + 1);
        expect(fetchPage).toHaveBeenCalledTimes(2);
    });

    it("takes a smaller page size for an API that allows fewer rows", async () => {
        const fetchPage = pages(250, 100);
        const progress = vi.fn();
        const rows = await exportAllPages(fetchPage, progress, 100);
        expect(rows).toEqual(Array.from({ length: 250 }, (_, i) => i));
        expect(fetchPage.mock.calls.map(([page]) => page)).toEqual([1, 2, 3]);
        expect(progress.mock.calls).toEqual([[100, 250], [200, 250], [250, 250]]);
    });

    it("stops at a short page even if the total said more", async () => {
        const fetchPage = vi.fn(async (page: number) => ({ items: page === 1 ? [1, 2] : [], total: 300 }));
        expect(await exportAllPages(fetchPage, undefined, 100)).toEqual([1, 2]);
        expect(fetchPage).toHaveBeenCalledTimes(1);
    });

    it("lets a failed page through", async () => {
        const fetchPage = vi.fn(async () => {
            throw new Error("Server error");
        });
        await expect(exportAllPages(fetchPage, undefined, 100)).rejects.toThrow("Server error");
    });
});
