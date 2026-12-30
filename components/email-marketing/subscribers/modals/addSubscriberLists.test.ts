import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Email Marketing â€º Tambah Subscriber: the mailing list picker searches the
// server as you type (it offered only the 10 newest lists), and opened from a
// list's page that list is picked even when it is an older one.
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const MODAL = read("components/email-marketing/subscribers/modals/AddSubscriberModal.tsx");
const DETAIL = read("components/email-marketing/mailing-lists/MailingListDetailClient.tsx");

const picker = MODAL.slice(MODAL.indexOf("<AppAutocomplete<MailingList, true, false, false>"));

describe("the mailing list picker", () => {
    it("asks for more than the first 10 lists, and searches by name", () => {
        expect(MODAL).toContain("const LIST_OPTIONS_LIMIT = 50;");
        expect(MODAL).toMatch(
            /useMailingLists\(\s*1,\s*LIST_OPTIONS_LIMIT,\s*debouncedListSearch\.trim\(\) \|\| undefined\s*\)/
        );
        expect(MODAL).not.toContain("useMailingLists();");
    });

    it("waits for a pause in the typing before asking", () => {
        expect(MODAL).toContain("const debouncedListSearch = useDebounce(listSearch, 400);");
        expect(picker).toContain("onInputChange={(_, newInputValue) => setListSearch(newInputValue)}");
        expect(picker).toContain("loading={isLoadingLists}");
    });

    it("starts with an empty search each time the window opens", () => {
        const reset = MODAL.slice(MODAL.indexOf("if (open) {"), MODAL.indexOf("const handleClose"));
        expect(reset).toContain("setListSearch('');");
    });
});

describe("opened from a list's page", () => {
    it("the page hands over its list, not only its id", () => {
        expect(DETAIL).toContain("defaultList={mailingList}");
        expect(DETAIL).not.toContain("defaultListId=");
        expect(MODAL).not.toContain("defaultListId");
    });

    it("that list is picked without waiting for it to be among the offered ones", () => {
        const reset = MODAL.slice(MODAL.indexOf("if (open) {"), MODAL.indexOf("const handleClose"));
        expect(reset).toMatch(/if \(defaultList\) \{\s*setSelectedLists\(\[\{\s*id: defaultList\.id,\s*name: defaultList\.name,/);
        expect(reset).not.toContain("listOptions.find");
    });

    it("a refreshed list on the page does not wipe what was typed", () => {
        expect(MODAL).toContain("}, [open, defaultList?.id]);");
    });
});
