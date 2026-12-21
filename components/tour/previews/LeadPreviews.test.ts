import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { LEADS_TABLE } from "@/lib/tours/leads";
import { LEAD_PREVIEWS } from "./LeadPreviews";
import { checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const COLUMNS_CODE = readFileSync("components/lead-management/lead-management-table/columns.tsx", "utf8");
const TABLE_CODE = readFileSync("components/lead-management/lead-management-table/data-table.tsx", "utf8");

/** The values of a `const NAME: Type[] = ['a', 'b']` list in columns.tsx. */
const listInColumns = (name: string) =>
  Array.from(COLUMNS_CODE.match(new RegExp(`${name}: \\w+\\[\\] = \\[([^\\]]*)\\]`))![1].matchAll(/'([^']+)'/g), (m) => m[1]);

describe("the pictures of the Leads guide", () => {
  // They are drawn, not photographed: a new column or action has to be added
  // to LEADS_TABLE too.
  it("have the columns and row actions of the real table", () => {
    const columns = Array.from(COLUMNS_CODE.matchAll(/header: text\.columns\.(\w+)/g), (m) => m[1]);
    expect(columns).toEqual(LEADS_TABLE.columns);

    const sortable = COLUMNS_CODE.split("header: text.columns.")
      .slice(1)
      .filter((column) => !column.split("accessor")[0].includes("enableSorting: false"))
      .map((column) => column.match(/^\w+/)![0]);
    expect(sortable).toEqual(LEADS_TABLE.sortable);

    const rowActions = TABLE_CODE.slice(TABLE_CODE.indexOf("rowActions={["), TABLE_CODE.indexOf("renderBulkActions"));
    expect(Array.from(rowActions.matchAll(/id: "(\w+)"/g), (m) => m[1])).toEqual(LEADS_TABLE.rowActions);
  });

  // The filter picture lists the statuses and sources in the dictionary's order.
  it("list the filter options in the table's order", () => {
    const { statuses, sources } = DICTIONARIES.id.leads;
    expect(Object.keys(statuses)).toEqual(listInColumns("LEAD_STATUSES"));
    expect(Object.keys(sources)).toEqual(listInColumns("LEAD_SOURCES"));
  });

  checkPreviews("leads", LEAD_PREVIEWS);
  checkNoRecordData(LEAD_PREVIEWS, ["views", "add", "row"]);
});
