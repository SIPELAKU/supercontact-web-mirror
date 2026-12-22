import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  BROADCAST_TEMPLATE_APPROVAL_STATUSES,
  BROADCAST_TEMPLATE_SORT_KEYS,
  TEMPLATE_LANGUAGES,
} from "@/lib/types/whatsapp-marketing";
import { WA_TEMPLATE_TABLE } from "@/lib/tours/waTemplates";
import {
  BULK_BUTTONS,
  CONTENT_TYPES,
  EDIT_BUTTONS,
  INFO_FIELDS,
  WA_BUBBLE,
  WA_DATE,
  WA_TEMPLATE_PREVIEWS,
} from "./TemplatePreviews";
import { between, bulkButtonsIn, checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8");
const DIR = "components/whatsapp-marketing/templates/";
const TABLE_CODE = read(`${DIR}BroadcastTemplatesTable.tsx`);
const SELECTOR_CODE = read(`${DIR}create/ContentTypeSelector.tsx`);
const INFO_CODE = read(`${DIR}detail/GeneralInfoDetail.tsx`);
const DETAIL_CODE = read(`${DIR}detail/TemplateDetailClient.tsx`);

const ids = (code: string, pattern: RegExp) => Array.from(code.matchAll(pattern), (m) => m[1]);

describe("the pictures of the Templates guide", () => {
  // They are drawn, not photographed: a new column, button or action has to
  // be added to the picture too.
  it("have the columns, sortable columns and row actions of the real table", () => {
    const columns = between(TABLE_CODE, "const columns", "return (").split("accessorKey: '").slice(1);
    expect(columns.map((column) => column.match(/header: text\.columns\.(\w+)/)![1])).toEqual(WA_TEMPLATE_TABLE.columns);

    // The Sort picture lists the columns the API sorts by, and only those.
    const sortable = columns.filter((column) => !column.includes("enableSorting: false"));
    expect(sortable.map((column) => column.match(/header: text\.columns\.(\w+)/)![1])).toEqual(WA_TEMPLATE_TABLE.sortable);
    sortable.forEach((column) => expect(BROADCAST_TEMPLATE_SORT_KEYS).toContain(column.match(/^(\w+)/)![1]));

    expect(ids(between(TABLE_CODE, "rowActions={[", "onRowClick"), /id: '(\w+)'/g)).toEqual(WA_TEMPLATE_TABLE.rowActions);
  });

  it("have the filters of the real table, drawn as FilterPanel draws them", () => {
    expect(ids(between(TABLE_CODE, "filters={[", "features={{"), /id: '(\w+)'/g)).toEqual(WA_TEMPLATE_TABLE.filters);
    // FilterPanel shows a list of up to six options as radios, a longer one as a dropdown.
    expect(BROADCAST_TEMPLATE_APPROVAL_STATUSES.length).toBeGreaterThan(6);
    expect(TEMPLATE_LANGUAGES.length).toBeLessThanOrEqual(6);
  });

  it("have the bulk buttons of the real table, in its order and look", () => {
    expect(bulkButtonsIn(TABLE_CODE, "rowActions={[")).toEqual(BULK_BUTTONS);
  });

  it("have the first content types of the create page, none of them unavailable", () => {
    const options = between(SELECTOR_CODE, "const OPTIONS", "];").split("\n").filter((line) => line.includes("label: '"));
    const first = options.slice(0, CONTENT_TYPES.length);
    expect(first.map((line) => line.match(/label: '([^']+)'/)![1])).toEqual(CONTENT_TYPES);
    first.forEach((line) => expect(line).not.toContain("unavailable"));
  });

  it("have the template page's facts and the buttons of its edit form", () => {
    expect(ids(between(INFO_CODE, "const infoItems", "];"), /label: text\.(\w+)/g)).toEqual(INFO_FIELDS);
    const buttons = between(DETAIL_CODE, "<Box sx={{ pt: 2", "</Box>");
    expect(ids(buttons, /text\.(save|submit|cancel)\b/g)).toEqual(EDIT_BUTTONS);
  });

  it("keep WhatsApp's colours on the phone in dark mode, as the create page does", () => {
    // Dark mode turns the classes bg-white and bg-[#F0F2F5] dark everywhere
    // (globals.css): dark text on a dark bubble. The phone uses inline colours.
    const code = read("components/tour/previews/TemplatePreviews.tsx").replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
    expect(code).not.toMatch(/className="[^"]*\bbg-(white|\[#F0F2F5\])/);
    const page = read(`${DIR}create/MessagePreview.tsx`);
    expect(page).toContain(`INCOMING_BG = '${WA_BUBBLE}'`);
    expect(page).toContain(`bgcolor: '${WA_DATE}'`);
  });

  checkPreviews("waTemplates", WA_TEMPLATE_PREVIEWS);
  // The statuses and content types are shown as the API sends them, in every language.
  checkNoRecordData(
    WA_TEMPLATE_PREVIEWS,
    ["create", "status", "row", "actions", "empty"],
    [...BROADCAST_TEMPLATE_APPROVAL_STATUSES, ...CONTENT_TYPES],
  );
});
