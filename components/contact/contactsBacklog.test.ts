import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { contactListQuery } from "./contactListQuery";
import { getInitials } from "@/lib/utils/initials";
import { pluralText } from "@/lib/utils/language";
import { id } from "@/lib/constants/i18n/id";
import { en } from "@/lib/constants/i18n/en";

// Contacts:
// - "All rows" export = the rows matching the search, sort and filters (it
//   used to export every contact);
// - "Hapus Semua" says how many were deleted and kept, or that it failed;
// - the contact page draws the initials itself instead of sending the
//   contact's name to an outside avatar service.
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const CLIENT = read("components/contact/ContactClient.tsx");
const HEADER = read("components/contact/detail/sections/ContactHeader.tsx");

const between = (code: string, start: string, end: string) => {
    const from = code.indexOf(start);
    expect(from).toBeGreaterThan(-1);
    const to = code.indexOf(end, from + start.length);
    expect(to).toBeGreaterThan(-1);
    return code.slice(from, to);
};
const EXPORT = between(CLIENT, "const handleExportRequest = useCallback(", "}, [getToken]);");
const LOAD = between(CLIENT, "const loadData = useCallback(", "}, [getToken]);");
const DELETE_ALL = between(CLIENT, "const handleConfirmDeleteAll = async () => {", "\n    };\n");

describe("the contact list's query", () => {
    it("carries search, sort and every filter", () => {
        const query = contactListQuery({
            search: "budi",
            sortBy: "name",
            sortOrder: "desc",
            filters: { customer_type_id: "ct1", region_id: "r1", tag_ids: ["t1", "t2"], source: "wa,web" },
        });
        expect(query.get("search")).toBe("budi");
        expect(query.get("sort_by")).toBe("name");
        expect(query.get("sort_order")).toBe("desc");
        expect(query.get("customer_type_id")).toBe("ct1");
        expect(query.get("region_id")).toBe("r1");
        expect(query.getAll("tag_ids")).toEqual(["t1", "t2"]);
        expect(query.get("source")).toBe("wa,web");
    });

    it("leaves out what is not set, and sorts ascending by default", () => {
        expect(contactListQuery({}).toString()).toBe("");
        expect(contactListQuery({ sortBy: "email" }).toString()).toBe("sort_by=email&sort_order=asc");
    });

    it("is the same for the table and for the export", () => {
        expect(LOAD).toContain("const params = contactListQuery({ search, sortBy, sortOrder, filters });");
        expect(EXPORT).toContain("const params = contactListQuery(query);");
    });
});

describe("Contacts export, All rows", () => {
    it("asks for what the table shows now", () => {
        expect(EXPORT).toContain("search: currentSearchRef.current,");
        expect(EXPORT).toContain("sortBy: currentSortByRef.current,");
        expect(EXPORT).toContain("sortOrder: currentSortOrderRef.current,");
        expect(EXPORT).toContain("filters: currentFiltersRef.current,");
        expect(EXPORT).not.toContain("&search=`");
    });

    it("walks the pages with the shared helper and reports progress", () => {
        expect(EXPORT).toContain("return exportAllPages<Contact>(async (page, limit) => {");
        expect(EXPORT).toContain("}, onProgress);");
        expect(EXPORT).toContain('if (page > 1) params.set("include_total", "false");');
    });

    it("a failed page is a failed export, not an empty one", () => {
        // fetchContactPage throws on a refused request (contactListLoad.test.ts).
        expect(EXPORT).toContain("const result = await fetchContactPage(token, params);");
        expect(EXPORT).not.toContain("catch");
        expect(EXPORT).not.toContain("return [];");
    });
});

describe("Hapus Semua", () => {
    it("tells how many were deleted and how many were kept", () => {
        expect(DELETE_ALL).toContain("const deleted = Number(result?.data?.deleted_contacts ?? 0);");
        expect(DELETE_ALL).toContain("const skipped = Number(result?.data?.skipped_contacts ?? 0);");
        expect(DELETE_ALL).toContain("if (deleted > 0) notify.success(pluralText(text.deleteAll.deleted, deleted, locale));");
        expect(DELETE_ALL).toContain("if (skipped > 0) notify.warning(pluralText(text.deleteAll.skipped, skipped, locale));");
        expect(DELETE_ALL).toContain("if (deleted === 0 && skipped === 0) notify.info(text.deleteAll.nothing);");
    });

    it("says it failed, with the API's own message", () => {
        expect(DELETE_ALL).toContain("notify.error(text.deleteAll.failed, { description: err?.message || undefined });");
    });

    it("has its texts in both languages", () => {
        for (const dictionary of [id, en]) {
            const texts = dictionary.contacts.deleteAll;
            expect(pluralText(texts.deleted, 3)).toContain("3");
            expect(pluralText(texts.skipped, 2)).toContain("2");
            expect(texts.nothing).toBeTruthy();
            expect(texts.failed).toBeTruthy();
        }
        expect(pluralText(en.contacts.deleteAll.deleted, 1)).toBe("1 contact deleted.");
        expect(pluralText(en.contacts.deleteAll.deleted, 4)).toBe("4 contacts deleted.");
        expect(pluralText(id.contacts.deleteAll.skipped, 2)).toBe(
            "2 kontak tidak dihapus karena masih terhubung ke calon klien atau pipeline."
        );
    });
});

describe("the contact page's avatar", () => {
    it("no longer loads a picture from an outside service", () => {
        expect(HEADER).not.toContain("ui-avatars");
        expect(HEADER).not.toContain("<img");
        expect(HEADER).toContain("{getInitials(contact.name)}");
    });

    it("draws up to two initials", () => {
        expect(getInitials("Budi Santoso")).toBe("BS");
        expect(getInitials("budi santoso wijaya")).toBe("BS");
        expect(getInitials("  Ani ")).toBe("A");
        expect(getInitials("")).toBe("?");
        expect(getInitials(null)).toBe("?");
    });

    it("the workspace keeps using the same initials", () => {
        const helpers = read("components/support/workspace/workspaceHelpers.ts");
        expect(helpers).toContain('export { getInitials } from "@/lib/utils/initials";');
        expect(helpers).not.toContain("export function getInitials");
    });
});
