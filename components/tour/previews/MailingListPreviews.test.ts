import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { EMAIL_MAILING_LIST_TABLE } from "@/lib/tours/emailMailingLists";
import { formatText } from "@/lib/utils/language";
import {
  DETAIL_BULK,
  DETAIL_BUTTONS,
  DETAIL_TABS,
  EMAIL_MAILING_LIST_PREVIEWS,
  SUBSCRIBER_COLUMNS,
  TICKED,
  VIEW_OPTIONS,
} from "./MailingListPreviews";
import { between, bulkButtonsIn, checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8");
const DIR = "components/email-marketing/mailing-lists/";
const PAGE_CODE = read(`${DIR}MailingListsClient.tsx`);
const TABLE_CODE = read(`${DIR}MailingListsTable.tsx`);
const ADD_CODE = read(`${DIR}modals/AddMailingListModal.tsx`);
const DETAIL_CODE = read(`${DIR}MailingListDetailClient.tsx`);
const DETAIL_COLUMNS_CODE = read(`${DIR}detail-columns.tsx`);

const ids = (code: string, pattern: RegExp) => Array.from(code.matchAll(pattern), (m) => m[1]);

// SORTABLE_COLUMNS of the API (app/repositories/mailing_list_repository.py).
// An unknown key is not refused: the list silently keeps its own order.
const API_SORT_KEYS = ["name", "subscriber_count", "created_at", "updated_at"];

/** The table's columns, each as its code. */
const columnBlocks = () => between(TABLE_CODE, "const columns", "[text, language]").split("accessorKey: '").slice(1);

describe("the pictures of the Mailing Lists guide", () => {
  // They are drawn, not photographed: a new column, button or action has to
  // be added to the picture too.
  it("have the columns and row actions of the real table, every column sorted by the API", () => {
    const columns = columnBlocks();
    expect(columns.map((column) => column.match(/header: text\.columns\.(\w+)/)![1])).toEqual(EMAIL_MAILING_LIST_TABLE.columns);

    // The Sort picture lists every column: the page sends a column's key as it is, and the API sorts by each.
    expect(columns.join("")).not.toContain("enableSorting: false");
    expect(PAGE_CODE).toContain("const sortBy = sort?.id;");
    columns.map((column) => column.match(/^(\w+)/)![1]).forEach((key) => expect(API_SORT_KEYS).toContain(key));

    const actions = between(TABLE_CODE, "rowActions={[", "renderEmptyState");
    expect(ids(actions, /id: '(\w+)'/g)).toEqual(EMAIL_MAILING_LIST_TABLE.rowActions);
    // Drawn red below a line, as the menu does with a destructive action.
    expect(actions.slice(actions.indexOf("id: 'delete'"))).toContain("destructive: true");
  });

  it("point at the number of subscribers, which every row has", () => {
    const count = columnBlocks().find((column) => column.startsWith("subscriber_count"))!;
    expect(count).toContain('<span data-tour="mailing-list-count">');
  });

  it("leave out filters and ticking, which the table does not have", () => {
    const features = between(TABLE_CODE, "features={{", "}}");
    expect(features).toContain("columnFilters: false");
    expect(features).not.toContain("rowSelection");
    expect(TABLE_CODE).not.toContain("renderBulkActions");
    expect(TABLE_CODE).not.toContain("filters={");
  });

  it("have the export and view menus of the real table", () => {
    const features = between(TABLE_CODE, "features={{", "}}");
    expect(features).toContain("export: { excel: true, csv: true }");
    expect(VIEW_OPTIONS).toEqual({
      density: /densityToggle: true/.test(features),
      fullScreen: /fullScreenToggle: true/.test(features),
    });
  });

  it("have the Add Mailing List window: its title, one field and two buttons", () => {
    expect(ADD_CODE).toContain("const text = t.emailLists.addForm;");
    expect(ADD_CODE).toContain("<DialogTitle>{text.title}</DialogTitle>");
    expect(ids(between(ADD_CODE, "<DialogContent", "</DialogContent>"), /\{text\.(name|placeholder)\}/g)).toEqual([
      "name", "placeholder",
    ]);
    expect(ids(between(ADD_CODE, "<DialogActions", "</DialogActions>"), /(t\.emailLists\.formCancel|text\.create)\b/g)).toEqual([
      "t.emailLists.formCancel", "text.create",
    ]);
  });

  it("have the list page's tabs, buttons, subscriber columns and bulk buttons", () => {
    expect(ids(between(DETAIL_CODE, "<AppTabs", "/>"), /text\.tabs\.(\w+)/g)).toEqual(DETAIL_TABS);
    expect(DETAIL_CODE).toContain("pluralText(text.subscriberCount, mailingList.subscriber_count");

    const buttons = between(DETAIL_CODE, "actions={", ") : undefined")
      .split("<AppButton")
      .slice(1)
      .map((button) => {
        const variant = button.match(/variantStyle="(\w+)"/)![1];
        const color = button.match(/color="(\w+)"/)?.[1];
        return { id: button.match(/\{text\.(\w+)\}/)![1], look: color === "gray" ? "gray" : variant };
      });
    expect(buttons).toEqual(DETAIL_BUTTONS);

    expect(ids(between(DETAIL_COLUMNS_CODE, "export const subscriberColumns", "const percent"), /header: labels\.(\w+)/g)).toEqual(
      SUBSCRIBER_COLUMNS,
    );
    // The subscriber tab can be ticked, and its bulk bar takes people out of the list.
    expect(between(DETAIL_CODE, "activeTab === 'subscribers' && (", "activeTab === 'campaigns' && (")).toContain("rowSelection: 'multi'");
    expect(bulkButtonsIn(DETAIL_CODE, "activeTab === 'campaigns' && (")).toEqual(DETAIL_BULK);
  });

  checkPreviews("emailMailingLists", EMAIL_MAILING_LIST_PREVIEWS);
  // The bulk buttons of the list page carry the number ticked: "Keluarkan (1)".
  checkNoRecordData(
    EMAIL_MAILING_LIST_PREVIEWS,
    ["add", "row", "actions", "empty"],
    Object.values(DICTIONARIES).flatMap(({ emailLists }) =>
      DETAIL_BULK.map(({ id }) => formatText(emailLists.detail.bulk[id], { count: TICKED })),
    ),
  );
});
