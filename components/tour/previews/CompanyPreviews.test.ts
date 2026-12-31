import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { DISCOVER_SORT_COLUMNS } from "@/components/data-intelligence/companies/companySort";
import { COMPANY_TABLE, COMPANY_TOUR } from "@/lib/tours/companies";
import { formatText } from "@/lib/utils/language";
import {
  COMPANY_PREVIEWS,
  EXAMPLE_COLUMNS,
  IMPORT_STEPS,
  LIST_TYPES,
  PROFILE_STATS,
  PROFILE_TABS,
  SAVED_BULK,
  SAVED_STATS,
  TICKED,
  VIEW_OPTIONS,
  WORKSPACE_TABS,
} from "./CompanyPreviews";
import { between, checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const PAGE_CODE = read("components/data-intelligence/companies/CompaniesWorkspaceClient.tsx");
const TABLE_CODE = read("components/data-intelligence/company-table/CompanyTable.tsx");
const IMPORT_CODE = read("components/data-intelligence/companies/ImportCompaniesModal.tsx");
const LIST_CODE = read("components/data-intelligence/lists/CreateListModal.tsx");
const PROFILE_CODE = read("components/data-intelligence/company-profile/CompanyProfile360Client.tsx");
const STATS_CODE = read("components/omnichannel/company/CompanyStats.tsx");

const ids = (code: string, pattern: RegExp) => Array.from(code.matchAll(pattern), (m) => m[1]);
const DISCOVER = between(PAGE_CODE, '{activeTab === "discover" && (', '{activeTab === "saved" && (');
const SAVED = between(PAGE_CODE, '{activeTab === "saved" && (', '{activeTab === "lists" && canUseLists && (');

describe("the pictures of the Companies guide", () => {
  // They are drawn, not photographed: a new column, button or tab has to be added to the picture too.
  it("have the columns of the real table", () => {
    const columns = between(TABLE_CODE, "const columns", "[enableColumnFilters, text, confidence, sources, locale, sortableColumns]");
    expect(ids(columns, /header: text\.(\w+)/g)).toEqual(COMPANY_TABLE.columns);
    EXAMPLE_COLUMNS.forEach((id) => expect(COMPANY_TABLE.columns).toContain(id));
  });

  it("point at Sort with the search, on Discover, which sorts by these columns", () => {
    expect(COMPANY_TOUR.steps.find((step) => step.id === "search")?.targets).toEqual(["table-search", "table-sort"]);
    expect(COMPANY_PREVIEWS.search).toBeDefined();
    expect(DISCOVER).toContain("sortableColumns={DISCOVER_SORT_COLUMNS}");
    // Each column's sort name (its id, or accessorKey) and its header key, in the table's order.
    const columns = between(TABLE_CODE, "const columns", "[enableColumnFilters, text, confidence, sources, locale, sortableColumns]");
    const pairs = Array.from(
      columns.matchAll(/(?:accessorKey|id): "(\w+)",[\s\S]*?header: text\.(\w+)/g),
      (m) => ({ sortName: m[1], header: m[2] }),
    );
    expect(pairs.map((pair) => pair.header)).toEqual(COMPANY_TABLE.columns);
    const sortable: readonly string[] = DISCOVER_SORT_COLUMNS;
    expect(pairs.filter((pair) => sortable.includes(pair.sortName)).map((pair) => pair.header)).toEqual(COMPANY_TABLE.sortable);
  });

  it("point at the confidence of a row, which the table draws as a chip", () => {
    const confidence = between(TABLE_CODE, 'id: "confidence_tier"', 'id: "source"');
    expect(confidence).toContain('<span data-tour="company-confidence">');
  });

  it("have the view menu of the real table", () => {
    const features = between(TABLE_CODE, "features={{", "}}");
    expect(VIEW_OPTIONS).toEqual({
      density: /densityToggle: true/.test(features),
      fullScreen: /fullScreenToggle: true/.test(features),
    });
  });

  it("have the import window's steps, upload box and template link", () => {
    const steps = between(IMPORT_CODE, "{/* Step indicator */}", "{/* Step 1: Upload */}");
    expect(ids(steps, /\{wizard\.steps\.(\w+)\}/g)).toEqual(IMPORT_STEPS);
    expect(steps).toContain("{text.results}");
    expect(IMPORT_CODE).toContain("title={text.title}");
    const upload = between(IMPORT_CODE, "{/* Step 1: Upload */}", "{/* Step 2: Column Mapping */}");
    expect(ids(upload, /\{(wizard\.upload\.\w+|text\.(?:formats|template|requiredNote))\}/g)).toEqual([
      "wizard.upload.remove", "wizard.upload.choose", "text.formats", "wizard.upload.browse", "text.template", "text.requiredNote",
    ]);
  });

  it("have the Create List window, opened by Save as List with Dynamic chosen", () => {
    expect(DISCOVER).toContain('onClick={() => openCreateList("dynamic")}');
    expect(LIST_CODE).toContain("{t.companies.lists.create}</h2>");
    expect(ids(LIST_CODE, /\{text\.(name|description|type)\}/g)).toEqual(["name", "description", "type"]);
    expect(ids(LIST_CODE, /setListType\("(\w+)"\)/g)).toEqual(LIST_TYPES);
    expect(LIST_CODE).toContain("currentFilter ? text.usesFilters : text.noFilters");
    expect(ids(between(LIST_CODE, "border-t border-gray-100 flex justify-end", "</div>"), /(t\.companies\.cancel|text\.submit)\b/g)).toEqual([
      "t.companies.cancel", "text.submit",
    ]);
  });

  it("have the company profile's figures, tabs and buttons", () => {
    expect(PROFILE_CODE).toContain(`const VALID_TABS: ProfileTab[] = [${PROFILE_TABS.map((id) => `"${id}"`).join(", ")}];`);
    expect(ids(between(PROFILE_CODE, "const stats = [", "];"), /\btitle: text\.stats\.(\w+)/g)).toEqual(PROFILE_STATS);
    expect(PROFILE_CODE).toContain("{text.lookup.button}");
    expect(PROFILE_CODE).toContain("{t.companies.discover.save}");
  });

  it("have the Discover tab's Save to CRM, per row and for the ticked ones", () => {
    expect(between(DISCOVER, "rowActions={", "renderBulkActions")).toContain('id: "save-to-crm",\n');
    expect(between(DISCOVER, 'id: "save-to-crm"', "onClick")).toContain("label: text.discover.save,");
    expect(between(DISCOVER, "renderBulkActions={", "/>\n")).toContain("text.discover.saveSelected");
  });

  it("have the tabs, the Saved tab's summary, Print PDF and bulk buttons, and the Lists tab's buttons", () => {
    // The Lists tab only for a role that may use lists.
    const quoted = (tabs: readonly string[]) => tabs.map((id) => `"${id}"`).join(", ");
    expect(PAGE_CODE).toContain(
      `const tabs: WorkspaceTab[] = canUseLists ? [${quoted(WORKSPACE_TABS)}] : [${quoted(WORKSPACE_TABS.filter((id) => id !== "lists"))}];`,
    );
    expect(PAGE_CODE).toContain("{tabs.map((tab) => (");
    expect(ids(STATS_CODE, /\btitle: text\.(\w+),/g)).toEqual(SAVED_STATS);
    expect(SAVED).toContain("{text.saved.print}");
    const bulk = between(SAVED, "renderBulkActions={", "/>\n").split("<AppButton").slice(1);
    expect(
      bulk.map((button) => ({
        id: button.match(/text\.saved\.(\w+)/)![1],
        variant: button.match(/variantStyle="(\w+)"/)![1],
      })),
    ).toEqual(SAVED_BULK.map((button) => ({ id: button.id, variant: "danger" in button ? "danger" : button.look })));
    expect(PAGE_CODE).toContain("{text.lists.mine}");
    expect(PAGE_CODE).toContain("{text.lists.create}");
    expect(PAGE_CODE).toContain("{text.lists.addCompanies}");
  });

  checkPreviews("companies", COMPANY_PREVIEWS);
  // Buttons with a number put in, "Hapus (1)", and the numbers of the import window's steps.
  checkNoRecordData(
    COMPANY_PREVIEWS,
    ["import", "saveList", "row", "select", "actions", "empty", "saved", "lists"],
    Object.values(DICTIONARIES).flatMap(({ companies }) => [
      formatText(companies.discover.saveSelected, { count: TICKED }),
      formatText(companies.saved.deleteSelected, { count: TICKED }),
    ]).concat([...IMPORT_STEPS, "results"].map((_, i) => String(i + 1))),
  );
});
