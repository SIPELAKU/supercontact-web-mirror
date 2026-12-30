import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchContactPage } from "./contactListQuery";

// Contacts: a server error used to show as "Belum ada kontak" (no contacts
// yet), because the list read the error body as a page without rows. Now the
// request is refused and the table shows its error state with "Coba lagi".
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const CLIENT = read("components/contact/ContactClient.tsx");

const between = (code: string, start: string, end: string) => {
    const from = code.indexOf(start);
    expect(from).toBeGreaterThan(-1);
    const to = code.indexOf(end, from + start.length);
    expect(to).toBeGreaterThan(-1);
    return code.slice(from, to);
};
const LOAD = between(CLIENT, "const loadData = useCallback(", "}, [getToken]);");

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);
afterEach(() => {
    fetchMock.mockReset();
});

const answer = (status: number, body: unknown) =>
    fetchMock.mockResolvedValueOnce({
        ok: status >= 200 && status < 300,
        status,
        json: async () => {
            if (typeof body === "string") throw new SyntaxError("Unexpected token <");
            return body;
        },
    });
const page = () => fetchContactPage("tok", new URLSearchParams({ page: "1", limit: "25" }));

describe("fetchContactPage", () => {
    it("a server error is refused with the API's message", async () => {
        answer(500, { success: false, error: { message: "Database unavailable" } });
        await expect(page()).rejects.toThrow("Database unavailable");
    });

    it("a server error with another body is refused too, without a message", async () => {
        answer(500, { detail: "Internal Server Error" });
        await expect(page()).rejects.toThrow(/^$/);
    });

    it("an error page that is not JSON is refused without a message", async () => {
        answer(502, "<html>Bad Gateway</html>");
        await expect(page()).rejects.toThrow(/^$/);
    });

    it("a 200 that is not JSON, such as a proxy's page, is refused without a message", async () => {
        answer(200, "<html>Sign in</html>");
        await expect(page()).rejects.toThrow(/^$/);
    });

    it("a 200 that says success: false is refused too", async () => {
        answer(200, { success: false, message: "Company not found" });
        await expect(page()).rejects.toThrow("Company not found");
    });

    it("reads the rows and the total", async () => {
        answer(200, { success: true, data: { contacts: [{ id: "c1" }, { id: "c2" }], total: 42 } });
        await expect(page()).resolves.toEqual({ contacts: [{ id: "c1" }, { id: "c2" }], total: 42 });
    });

    it("also reads rows sent as a plain list", async () => {
        answer(200, { success: true, data: [{ id: "c1" }], total: 1 });
        await expect(page()).resolves.toEqual({ contacts: [{ id: "c1" }], total: 1 });
    });

    it("a page asked without a count has total null, an empty page is no error", async () => {
        answer(200, { success: true, data: { contacts: [], total: null } });
        await expect(page()).resolves.toEqual({ contacts: [], total: null });
    });

    it("asks the contact list with the token and the query", async () => {
        answer(200, { success: true, data: { contacts: [], total: 0 } });
        await fetchContactPage("tok", new URLSearchParams({ search: "budi & co", page: "2" }));
        const [url, init] = fetchMock.mock.calls[0];
        expect(url).toMatch(/\/contacts\?search=budi\+%26\+co&page=2$/);
        expect(init.headers.Authorization).toBe("Bearer tok");
    });
});

describe("the Contacts table", () => {
    it("loads its rows with the same request as the export", () => {
        expect(LOAD).toContain("const { contacts, total } = await fetchContactPage(token, params);");
        expect(LOAD).not.toContain("res.json()");
    });

    it("a refused request becomes the error state, not an empty list", () => {
        expect(LOAD).toMatch(/catch \(err: any\) \{\s*if \(!isLatest\(\)\) return;\s*setError\(err\.message \|\| ""\);/);
        expect(CLIENT).toContain("isError={error !== null}");
        expect(CLIENT).toContain("errorMessage={error === null ? undefined : error || text.loadFailed}");
    });

    it("keeps the first total when a later batch skips the count", () => {
        expect(LOAD).toContain("if (total !== null) setTotalCount(total);");
    });
});
