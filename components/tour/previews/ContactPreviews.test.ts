import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { CONTACT_TABLE } from "@/lib/tours/contacts";
import { ADD_FIELDS, BULK_BUTTONS, CONTACT_PREVIEWS } from "./ContactPreviews";
import { between, bulkButtonsIn, checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8");
const COLUMNS_CODE = read("components/contact/columns.tsx");
const TABLE_CODE = read("components/contact/ContactTable.tsx");
const ADD_CODE = read("components/contact/modal/AddContactModal.tsx");
const DETAIL_CODE = read("components/contact/detail/ContactDetailClient.tsx");

describe("the pictures of the Contacts guide", () => {
  // They are drawn, not photographed: a new column, button or action has to
  // be added to the picture too.
  it("have the columns and row actions of the real table", () => {
    const columns = Array.from(COLUMNS_CODE.matchAll(/header: text\.columns\.(\w+)/g), (m) => m[1]);
    expect(columns).toEqual(CONTACT_TABLE.columns);

    const sortable = COLUMNS_CODE.split("header: text.columns.")
      .slice(1)
      .filter((column) => !column.split("accessor")[0].includes("enableSorting: false"))
      .map((column) => column.match(/^\w+/)![0]);
    expect(sortable).toEqual(CONTACT_TABLE.sortable);

    const rowActions = between(TABLE_CODE, "rowActions={[", "renderTopLeftToolbar");
    expect(Array.from(rowActions.matchAll(/id: "(\w+)"/g), (m) => m[1])).toEqual(CONTACT_TABLE.rowActions);
  });

  it("have the bulk buttons of the real table, in its order and look", () => {
    expect(bulkButtonsIn(TABLE_CODE, "<AppDialog")).toEqual(BULK_BUTTONS);
  });

  it("have the add window's fields and the contact's tabs in the real order", () => {
    const fields = between(ADD_CODE, "<AppInput", "<ContactCommercialFields");
    expect(Array.from(fields.matchAll(/label=\{text\.(\w+)\}/g), (m) => m[1])).toEqual(ADD_FIELDS);

    const tabs = between(DETAIL_CODE, "<AppTabs", "/>");
    expect(Array.from(tabs.matchAll(/value: "(\w+)"/g), (m) => m[1])).toEqual(Object.keys(DICTIONARIES.id.contactDetail.tabs));
  });

  checkPreviews("contacts", CONTACT_PREVIEWS);
  checkNoRecordData(CONTACT_PREVIEWS, ["add", "history", "row", "empty"]);
});
