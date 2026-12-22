import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { CAPTURE_TABLE } from "@/lib/tours/smartCapture";
import { SMART_CAPTURE_PREVIEWS, STATUS_ITEM_COLORS, STATUS_MENUS } from "./SmartCapturePreviews";
import { checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const TABLE_CODE = readFileSync("components/smart-capture/LeadMagnetsTable.tsx", "utf8").replace(/\r\n/g, "\n");
// The status chip returns "<>" too, so the end is searched after the start.
const COLUMNS_START = TABLE_CODE.indexOf("const columns = useMemo");
const COLUMNS_CODE = TABLE_CODE.slice(COLUMNS_START, TABLE_CODE.indexOf("<SuperTable", COLUMNS_START));
const ROW_ACTIONS_CODE = TABLE_CODE.slice(TABLE_CODE.indexOf("rowActions={["), TABLE_CODE.indexOf("renderBulkActions="));
const BULK_CODE = TABLE_CODE.slice(TABLE_CODE.indexOf("renderBulkActions="), TABLE_CODE.indexOf("renderTopLeftToolbar="));
const STATUS_CELL_CODE = TABLE_CODE.slice(TABLE_CODE.indexOf("const StatusCell"), TABLE_CODE.indexOf("const LeadMagnetsTable"));

describe("the pictures of the Smart Capture guide", () => {
  // They are drawn, not photographed: a new column or action has to be added
  // to CAPTURE_TABLE too.
  it("have the columns, sorting and actions of the real table", () => {
    expect(Array.from(COLUMNS_CODE.matchAll(/header: text\.columns\.(\w+)/g), (m) => m[1])).toEqual(CAPTURE_TABLE.columns);
    // Every column sorts: none turns it off, and the table has sorting on.
    expect(COLUMNS_CODE).not.toContain("enableSorting: false");
    expect(TABLE_CODE).toMatch(/sorting: true/);
    expect(CAPTURE_TABLE.sortable).toEqual(CAPTURE_TABLE.columns);

    expect(Array.from(ROW_ACTIONS_CODE.matchAll(/id: '([\w-]+)'/g), (m) => m[1])).toEqual(CAPTURE_TABLE.rowActions);
    const deleteCode = ROW_ACTIONS_CODE.slice(ROW_ACTIONS_CODE.indexOf("id: 'delete'"));
    expect(deleteCode).toContain("destructive: true");
  });

  it("show the bulk buttons in the order of the bar", () => {
    expect(Array.from(BULK_CODE.matchAll(/text\.(\w+Count)/g), (m) => m[1])).toEqual([
      "duplicateCount", "updateStatusCount", "deleteCount",
    ]);
  });

  // An Active magnet offers only Set as Inactive (red), an Inactive one only
  // Set as Active (green), a Draft both.
  it("show the status menu as the chip builds it", () => {
    // Each menu item with the status it is hidden on: `{!isActive && (...`.
    const items = STATUS_CELL_CODE.split("{!")
      .filter((code) => /^is\w+ && \(/.test(code))
      .map((code) => ({ code, item: code.match(/text\.(set\w+)/)![1], hiddenOn: code.match(/^is(\w+)/)![1] }));
    expect(items.map(({ item }) => item)).toEqual(Object.keys(STATUS_ITEM_COLORS));
    for (const { code, item, hiddenOn } of items) {
      // It sets the status it is hidden on, in its colour.
      expect(code, item).toContain(`handleStatusChange('${hiddenOn}')`);
      expect(code, item).toContain(STATUS_ITEM_COLORS[item as keyof typeof STATUS_ITEM_COLORS].match(/#\w+/)![0]);
    }
    for (const { status, items: drawn } of STATUS_MENUS) {
      expect(drawn, status).toEqual(items.filter(({ hiddenOn }) => hiddenOn !== status).map(({ item }) => item));
    }
  });

  checkPreviews("smartCapture", SMART_CAPTURE_PREVIEWS);
  // Not `select`: its buttons carry a count ("Duplikat (2)"), which is not a record's data.
  checkNoRecordData(SMART_CAPTURE_PREVIEWS, ["add", "search", "row", "status", "actions", "empty"]);
});
