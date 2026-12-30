import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Notes: the search is encoded, so "&", "#" or "+" in it reach the API whole
// instead of cutting the request apart.
const PAGE = readFileSync("app/(app)/notes/page.tsx", "utf8").replace(/\r\n/g, "\n");

describe("Notes search", () => {
    it("builds the query encoded", () => {
        expect(PAGE).toContain("const query = new URLSearchParams({ search: debouncedSearch, sort_order: order });");
        expect(PAGE).toContain("`${process.env.NEXT_PUBLIC_API_URL}/notes?${query.toString()}`");
    });

    it("no longer pastes the typed text into the address", () => {
        expect(PAGE).not.toContain("search=${debouncedSearch}");
    });

    it("keeps the search whole, sort included", () => {
        const query = new URLSearchParams({ search: "Rapat A&B #2 + C", sort_order: "desc" });
        expect(query.get("search")).toBe("Rapat A&B #2 + C");
        expect(query.get("sort_order")).toBe("desc");
        expect(new URLSearchParams(query.toString()).get("search")).toBe("Rapat A&B #2 + C");
        // What the old address did with it: the text stopped at "&".
        expect(new URLSearchParams("search=Rapat A&B #2 + C&sort_order=desc").get("search")).toBe("Rapat A");
    });
});
