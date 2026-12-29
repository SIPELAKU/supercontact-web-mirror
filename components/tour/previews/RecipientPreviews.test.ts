import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { WA_RECIPIENT_SORT_KEYS } from "@/lib/types/whatsapp-marketing";
import { WA_RECIPIENT_TABLE } from "@/lib/tours/waRecipients";
import { BULK_BUTTONS, FORM_COLUMNS, WA_RECIPIENT_PREVIEWS } from "./RecipientPreviews";
import { between, bulkButtonsIn, checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8");
const TABLE_CODE = read("components/whatsapp-marketing/recipients/RecipientsTable.tsx");
const FORM_CODE = read("components/whatsapp-marketing/recipients/AddRecipientModal.tsx");

const ids = (code: string, pattern: RegExp) => Array.from(code.matchAll(pattern), (m) => m[1]);

describe("the pictures of the Recipients guide", () => {
  // They are drawn, not photographed: a new column, button or action has to
  // be added to the picture too.
  it("have the columns and row actions of the real table", () => {
    expect(ids(TABLE_CODE, /header: text\.columns\.(\w+)/g)).toEqual(WA_RECIPIENT_TABLE.columns);

    // The Sort picture lists every column but Groups: each one is a key the API sorts by.
    expect(TABLE_CODE.match(/enableSorting: false/g)).toHaveLength(1);
    expect(between(TABLE_CODE, "id: 'broadcast_groups'", "Cell:")).toContain("enableSorting: false");
    const accessors = ids(TABLE_CODE, /accessorKey: '(\w+)'/g);
    expect(accessors).toHaveLength(WA_RECIPIENT_TABLE.sortable.length);
    accessors.forEach((key) => expect(WA_RECIPIENT_SORT_KEYS).toContain(key));
    expect(WA_RECIPIENT_TABLE.columns.filter((id) => id !== "groups")).toEqual(WA_RECIPIENT_TABLE.sortable);
    expect(between(read("components/tour/previews/RecipientPreviews.tsx"), "const Sort = ", "};")).toContain(
      "<SortPreview columns={WA_RECIPIENT_TABLE.sortable.map((id) => columns[id])} />",
    );

    const actions = between(TABLE_CODE, "rowActions={[", "<SaveAsModal");
    expect(ids(actions, /id: '(\w+)'/g)).toEqual(WA_RECIPIENT_TABLE.rowActions);
    const quick = actions.split("id: '").slice(1).filter((action) => action.includes("placement: 'quick'"));
    expect(quick.map((action) => action.match(/^\w+/)![0])).toEqual(WA_RECIPIENT_TABLE.quickActions);
  });

  it("have the bulk buttons of the real table, in its order and look", () => {
    expect(bulkButtonsIn(TABLE_CODE, "onRowClick")).toEqual(BULK_BUTTONS);
  });

  it("have the form's fields in its two columns", () => {
    const left = between(FORM_CODE, "{/* Left column */}", "{/* Right column */}");
    const right = between(FORM_CODE, "{/* Right column */}", "<AppAutocomplete");
    expect(ids(left, /label=\{text\.fields\.(\w+)\}/g)).toEqual(FORM_COLUMNS.left);
    expect(ids(right, /label=\{text\.fields\.(\w+)\}/g)).toEqual(FORM_COLUMNS.right);
  });

  checkPreviews("waRecipients", WA_RECIPIENT_PREVIEWS);
  checkNoRecordData(WA_RECIPIENT_PREVIEWS, ["add", "history", "row", "actions", "empty"]);
});
