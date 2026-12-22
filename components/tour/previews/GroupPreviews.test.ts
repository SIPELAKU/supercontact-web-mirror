import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { BROADCAST_GROUP_SORT_KEYS } from "@/lib/types/whatsapp-marketing";
import { WA_GROUP_TABLE } from "@/lib/tours/waGroups";
import {
  ADD_BUTTONS,
  BULK_BUTTONS,
  DETAIL_BUTTONS,
  DETAIL_TABS,
  MEMBER_COLUMNS,
  VIEW_OPTIONS,
  WA_GROUP_PREVIEWS,
} from "./GroupPreviews";
import { between, bulkButtonsIn, checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8");
const DIR = "components/whatsapp-marketing/group-broadcasting/";
const TABLE_CODE = read(`${DIR}GroupBroadcastingTable.tsx`);
const ADD_CODE = read(`${DIR}modals/AddGroupBroadcastModal.tsx`);
const DETAIL_CODE = read("app/(app)/whatsapp-marketing/group-broadcasting/[id]/page.tsx");

const ids = (code: string, pattern: RegExp) => Array.from(code.matchAll(pattern), (m) => m[1]);

describe("the pictures of the Groups guide", () => {
  // They are drawn, not photographed: a new column, button or action has to
  // be added to the picture too.
  it("have the columns and row actions of the real table, every column sorted by the API", () => {
    const columns = between(TABLE_CODE, "const columns", "return (").split("accessorKey: '").slice(1);
    expect(columns.map((column) => column.match(/header: text\.columns\.(\w+)/)![1])).toEqual(WA_GROUP_TABLE.columns);
    // The Sort picture lists every column: none is left out of the sort, and the API sorts by each.
    columns.forEach((column) => expect(column).not.toContain("enableSorting: false"));
    expect(columns.map((column) => column.match(/^(\w+)/)![1])).toEqual(BROADCAST_GROUP_SORT_KEYS);

    expect(ids(between(TABLE_CODE, "rowActions={[", "renderEmptyState"), /id: '(\w+)'/g)).toEqual(WA_GROUP_TABLE.rowActions);
  });

  it("have the bulk buttons of the real table, in its order and look", () => {
    expect(bulkButtonsIn(TABLE_CODE, "rowActions={[")).toEqual(BULK_BUTTONS);
  });

  it("have the view menu of the real table: the columns only", () => {
    const features = between(TABLE_CODE, "features={{", "}}");
    expect(VIEW_OPTIONS).toEqual({
      density: /densityToggle: true/.test(features),
      fullScreen: /fullScreenToggle: true/.test(features),
    });
    // SuperTable's own defaults, when the table does not say.
    const config = read("components/ui/super-table/hooks/useTableConfig.tsx");
    expect(config).toContain("densityToggle = false,");
    expect(config).toContain("fullScreenToggle = false,");
  });

  it("have the buttons of the Add Group window", () => {
    expect(ids(between(ADD_CODE, "<DialogActions", "</DialogActions>"), /text\.form\.(cancel|create)\b/g)).toEqual(ADD_BUTTONS);
  });

  it("have the group page's tabs, buttons and member columns", () => {
    expect(ids(between(DETAIL_CODE, "<AppTabs", "/>"), /detail\.tabs\.(\w+)/g)).toEqual(DETAIL_TABS);
    expect(ids(between(DETAIL_CODE, "renderTopLeftToolbar", "renderEmptyState"), /\{detail\.(\w+)\}/g)).toEqual(DETAIL_BUTTONS);
    expect(ids(between(DETAIL_CODE, "const recipientColumns", "const campaignColumns"), /header: detail\.columns\.(\w+)/g)).toEqual(
      MEMBER_COLUMNS,
    );
  });

  checkPreviews("waGroups", WA_GROUP_PREVIEWS);
  checkNoRecordData(WA_GROUP_PREVIEWS, ["add", "row", "actions", "empty"]);
});
