import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { BROADCAST_SORT_KEYS, BROADCAST_STATUSES } from "@/lib/types/whatsapp-marketing";
import { WA_BROADCAST_TABLE } from "@/lib/tours/waBroadcasts";
import {
  AUDIENCE_BUTTONS,
  BULK_BUTTONS,
  CREATE_BUTTONS,
  CREATE_FIELDS,
  DRAFT_ONLY,
  RECIPIENT_COLUMNS,
  RECIPIENT_STATUS_COLORS,
  STAT_CARDS,
  VIEW_OPTIONS,
  WA_BROADCAST_PREVIEWS,
} from "./BroadcastPreviews";
import { between, bulkButtonsIn, checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8");
const DIR = "components/whatsapp-marketing/broadcasting-wa/";
const TABLE_CODE = read(`${DIR}BroadcastingWATable.tsx`);
const CLIENT_CODE = read(`${DIR}BroadcastingWAClient.tsx`);
const CREATE_CODE = read(`${DIR}modals/AddBroadcastModal.tsx`);
const STATS_CODE = read(`${DIR}modals/ViewBroadcastStatsModal.tsx`);

const ids = (code: string, pattern: RegExp) => Array.from(code.matchAll(pattern), (m) => m[1]);
/** The code of each row action, by its id. */
const rowActions = () =>
  Object.fromEntries(
    between(TABLE_CODE, "rowActions={[", "entityLabel")
      .split(/\{\r?\n/)
      .map((block) => [block.match(/id: "(\w+)"/)?.[1], block] as const)
      .filter(([id]) => id),
  );

describe("the pictures of the Broadcasts guide", () => {
  // They are drawn, not photographed: a new column, button or action has to
  // be added to the picture too.
  it("have the columns of the real table, and sort by those the API sorts", () => {
    const columns = between(TABLE_CODE, "const columns", "], [text, language]").split('id: "').slice(1);
    expect(columns.map((column) => column.match(/header: text\.columns\.(\w+)/)![1])).toEqual(WA_BROADCAST_TABLE.columns);

    const sortable = columns.filter((column) => !column.includes("enableSorting: false"));
    expect(sortable.map((column) => column.match(/header: text\.columns\.(\w+)/)![1])).toEqual(WA_BROADCAST_TABLE.sortable);
    expect(sortable.map((column) => column.match(/^(\w+)/)![1])).toEqual(BROADCAST_SORT_KEYS);
  });

  it("have the row actions of the real table, Edit and Delete for a Draft only", () => {
    const actions = rowActions();
    expect(Object.keys(actions)).toEqual(WA_BROADCAST_TABLE.rowActions);
    for (const [id, reason] of Object.entries(DRAFT_ONLY)) {
      expect(actions[id]).toContain('=== "draft"');
      expect(actions[id]).toContain(`text.actions.${reason}`);
    }
    for (const id of WA_BROADCAST_TABLE.rowActions.filter((id) => !(id in DRAFT_ONLY))) {
      expect(actions[id]).not.toContain("disabled");
    }
  });

  it("have the status filter of the real table, drawn as FilterPanel draws it", () => {
    const filters = between(TABLE_CODE, "filters={[", "features={{");
    expect(ids(filters, /id: "(\w+)"/g)).toEqual(["status"]);
    expect(filters).toContain("BROADCAST_STATUSES.map");
    // FilterPanel shows a list of up to six options as choices, a longer one as a dropdown.
    expect(BROADCAST_STATUSES.length).toBeLessThanOrEqual(6);
  });

  it("have the bulk buttons of the real page, in its order and look", () => {
    expect(bulkButtonsIn(CLIENT_CODE, "<AddBroadcastModal")).toEqual(BULK_BUTTONS);
  });

  it("have the export and view menus of the real table", () => {
    const features = between(TABLE_CODE, "features={{", "}}");
    expect(features).toContain("export: { excel: true, csv: true }");
    expect(VIEW_OPTIONS).toEqual({
      density: /densityToggle: true/.test(features),
      fullScreen: /fullScreenToggle: true/.test(features),
    });
  });

  it("have the fields and buttons of the Create Broadcast window", () => {
    const top = between(CREATE_CODE, "<Grid container spacing={2}>", "<Divider />");
    // "Send From" only shows with more than one WhatsApp account; the picture leaves it out.
    expect(top).toMatch(/accounts\.length > 1 && \(\s*<Grid[^]*?\{form\.sendFrom\}/);
    expect(ids(top, /form\.(name|sendFrom|template)\b/g).filter((id) => id !== "sendFrom")).toEqual(CREATE_FIELDS);

    expect(ids(between(CREATE_CODE, "<Stack direction=\"row\" spacing={2}", "<AppAutocomplete"), /\{form\.(\w+)\}/g)).toEqual(AUDIENCE_BUTTONS);
    expect(ids(between(CREATE_CODE, "<DialogActions", "</DialogActions>"), /\{form\.(\w+)\}/g)).toEqual(CREATE_BUTTONS);
  });

  it("have the boxes, recipient columns and status colours of the stats window", () => {
    expect(ids(between(STATS_CODE, "<StatCard", "<ExportFormatMenu"), /label=\{text\.metrics\.(\w+)\}/g)).toEqual(STAT_CARDS);
    expect(ids(between(STATS_CODE, "const columns", "], [detail]"), /header: detail\.columns\.(\w+)/g)).toEqual(RECIPIENT_COLUMNS);
    for (const [status, color] of Object.entries(RECIPIENT_STATUS_COLORS)) {
      expect(STATS_CODE).toMatch(new RegExp(`val === '${status}'[^\\n]*color = "${color}"`));
    }
  });

  checkPreviews("waBroadcasts", WA_BROADCAST_PREVIEWS);
  // The create window has only the app's words: its variable label carries a number ("Variabel {{1}}").
  checkNoRecordData(WA_BROADCAST_PREVIEWS, ["status", "row", "actions", "empty"], Object.keys(RECIPIENT_STATUS_COLORS));
});
