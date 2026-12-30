import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Companies: Save to CRM, Import CSV and Delete need the full "companies"
// grant. The API refuses them for companies:read, so that role does not see them.
const read = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const PAGE = read("components/data-intelligence/companies/CompaniesWorkspaceClient.tsx");
const PROFILE = read("components/data-intelligence/company-profile/CompanyProfile360Client.tsx");

const between = (code: string, start: string, end: string) => {
    const from = code.indexOf(start);
    expect(from).toBeGreaterThan(-1);
    const to = code.indexOf(end, from + start.length);
    expect(to).toBeGreaterThan(-1);
    return code.slice(from, to);
};

const DISCOVER = between(PAGE, '{activeTab === "discover" && (', '{activeTab === "saved" && (');
const SAVED = between(PAGE, '{activeTab === "saved" && (', '{activeTab === "lists" && canUseLists && (');

describe("Companies list", () => {
    it("asks for the full companies permission", () => {
        expect(PAGE).toContain('const canManage = can("companies");');
    });

    it("shows Import only with it", () => {
        const gate = between(DISCOVER, "{canManage && (", "</AppButton>");
        expect(gate).toContain("setShowImportCompanies(true)");
        expect(gate).toContain("text.discover.import");
        expect(PAGE.split("setShowImportCompanies(true)")).toHaveLength(2);
    });

    it("Save as list does not need it (lists have a permission of their own)", () => {
        expect(DISCOVER).toContain('onClick={() => openCreateList("dynamic")}');
        expect(between(DISCOVER, 'openCreateList("dynamic")', "</AppButton>")).not.toContain("canManage");
    });

    it("Discover: Save to CRM per row and for selected rows only with it", () => {
        expect(between(DISCOVER, "rowActions={", "renderBulkActions")).toMatch(/canManage\s*\?\s*\[\s*\{\s*id: "save-to-crm"/);
        expect(between(DISCOVER, "rowActions={", "renderBulkActions")).toContain(": undefined");
        const bulk = between(DISCOVER, "renderBulkActions={", "/>\n");
        expect(bulk).toMatch(/canManage\s*\?\s*\(\{ selectedRows, clearSelection \}\)/);
        expect(bulk).toContain("handleBulkSaveToCrm");
        expect(bulk).toContain(": undefined");
    });

    it("Discover: no checkboxes without it, as there is nothing to do with them", () => {
        expect(DISCOVER).toContain('rowSelection={canManage ? "multi" : "none"}');
    });

    it("Saved: Delete per row only with it", () => {
        const rows = between(SAVED, "rowActions={", "renderBulkActions");
        expect(rows).toMatch(/canManage\s*\?\s*\[\s*\{\s*id: "delete"/);
        expect(rows).toContain(": undefined");
    });

    it("Saved: Delete for selected rows only with it, Add to list does not need it", () => {
        const bulk = between(SAVED, "renderBulkActions={", "/>\n");
        expect(between(bulk, "{canManage && (", ")}")).toContain("handleBulkDeleteSaved");
        expect(between(bulk, "openAddSelectedToList", "</AppButton>")).not.toContain("canManage");
        expect(bulk.indexOf("openAddSelectedToList")).toBeLessThan(bulk.indexOf("{canManage && ("));
    });

    it("Lists tab keeps its own actions (the API checks another permission there)", () => {
        const lists = PAGE.slice(PAGE.indexOf('{activeTab === "lists" && canUseLists && ('));
        expect(lists).toContain('id: "remove"');
        expect(between(lists, "rowActions={", "]}")).not.toContain("canManage");
    });
});

describe("Company detail page", () => {
    it("shows Save to CRM only with the full companies permission", () => {
        expect(PROFILE).toContain('const canSaveToCrm = usePermission().can("companies");');
        const save = between(PROFILE, "{isSaved ? (", ": null}");
        expect(save).toMatch(/\) : canSaveToCrm \? \(\s*<AppButton variantStyle="primary" onClick=\{handleSaveToCrm\}/);
    });

    it("still shows the saved badge after saving", () => {
        expect(between(PROFILE, "{isSaved ? (", ": canSaveToCrm")).toContain("text.savedToCrm");
    });
});
