import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { EMAIL_SUBSCRIBER_TABLE } from "@/lib/tours/emailSubscribers";
import { BULK_BUTTONS, EMAIL_SUBSCRIBER_PREVIEWS, FORM_FIELDS } from "./SubscriberPreviews";
import { between, bulkButtonsIn, checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8");
const PAGE_CODE = read("components/email-marketing/subscribers/SubscribersClient.tsx");
const TABLE_CODE = read("components/email-marketing/subscribers/SubscribersTable.tsx");
const ADD_CODE = read("components/email-marketing/subscribers/modals/AddSubscriberModal.tsx");
const EDIT_CODE = read("components/email-marketing/subscribers/modals/EditSubscriberModal.tsx");

const ids = (code: string, pattern: RegExp) => Array.from(code.matchAll(pattern), (m) => m[1]);

// SORTABLE_COLUMNS of the API (app/repositories/subscriber_repository.py). An
// unknown key is not refused: the list silently keeps its own order.
const API_SORT_KEYS = ["name", "email", "company", "position", "created_at", "updated_at"];

describe("the pictures of the Subscribers guide", () => {
  // They are drawn, not photographed: a new column, button or action has to
  // be added to the picture too.
  it("have the columns and row actions of the real table", () => {
    expect(ids(TABLE_CODE, /header: text\.columns\.(\w+)/g)).toEqual(EMAIL_SUBSCRIBER_TABLE.columns);

    // The Sort picture lists every column but Mailing Lists: the page sends a
    // column's key as it is, and each one is a key the API sorts by.
    expect(TABLE_CODE.match(/enableSorting: false/g)).toHaveLength(1);
    expect(between(TABLE_CODE, "id: 'mailing_lists'", "Cell:")).toContain("enableSorting: false");
    expect(PAGE_CODE).toContain("const sortBy = sort?.id;");
    const accessors = ids(TABLE_CODE, /accessorKey: '(\w+)'/g);
    expect(accessors).toEqual(EMAIL_SUBSCRIBER_TABLE.sortable);
    accessors.forEach((key) => expect(API_SORT_KEYS).toContain(key));
    expect(EMAIL_SUBSCRIBER_TABLE.columns.filter((id) => id !== "mailingLists")).toEqual(EMAIL_SUBSCRIBER_TABLE.sortable);
    expect(between(read("components/tour/previews/SubscriberPreviews.tsx"), "const Sort = ", "};")).toContain(
      "<SortPreview columns={EMAIL_SUBSCRIBER_TABLE.sortable.map((id) => columns[id])} />",
    );

    const actions = between(TABLE_CODE, "rowActions={[", "<SaveAsModal");
    expect(ids(actions, /id: '(\w+)'/g)).toEqual(EMAIL_SUBSCRIBER_TABLE.rowActions);
    const quick = actions.split("id: '").slice(1).filter((action) => action.includes("placement: 'quick'"));
    expect(quick.map((action) => action.match(/^\w+/)![0])).toEqual(EMAIL_SUBSCRIBER_TABLE.quickActions);
  });

  it("have the bulk buttons of the real table, in its order and look", () => {
    expect(bulkButtonsIn(TABLE_CODE, "rowActions={[")).toEqual(BULK_BUTTONS);
  });

  it("have the add window's fields and mailing list picker, in its order", () => {
    const manual = between(ADD_CODE, "creationMode === 'manual' ?", "<AppAutocomplete");
    expect(ids(manual, /label=\{text\.(\w+)\}/g)).toEqual(FORM_FIELDS);
    // Then, in both modes, the mailing list picker.
    const lists = between(ADD_CODE, "<AppAutocomplete<MailingList", "/>");
    expect(lists).toContain("label={text.lists}");
    expect(lists).toContain("placeholder={text.listsPlaceholder}");
  });

  it("have the edit window's fields with the email locked, the custom field box and the buttons", () => {
    // The Edit window also shows the mailing lists it is in, after the address.
    expect(ids(EDIT_CODE, /<label>\{text\.(\w+)\}<\/label>/g)).toEqual([...FORM_FIELDS, "mailingLists"]);
    const picture = between(read("components/tour/previews/SubscriberPreviews.tsx"), "const EditForm = ", "<FormButtons");
    expect(picture.indexOf("{form.mailingLists}")).toBeGreaterThan(picture.indexOf("FORM_FIELDS.map"));
    expect(picture).toContain("{form.mailingListsHint}");
    expect(EDIT_CODE).toContain("{text.mailingListsHint}");
    const email = between(EDIT_CODE, "<label>{text.email}</label>", "</Box>");
    expect(email).toContain("disabled");
    expect(email).toContain("helperText={text.emailLocked}");
    const addField = between(EDIT_CODE, "{/* Add Custom Field */}", "</DialogContent>");
    for (const word of ["{text.addCustomField}", "placeholder={text.customFieldNamePlaceholder}", "{text.addField}"]) {
      expect(addField).toContain(word);
    }
    // The second DialogActions: the first is the window shown when the subscriber was not found.
    expect(ids(between(EDIT_CODE, "<DialogActions sx", "</DialogActions>"), /text\.(cancel|saveChanges)\b/g)).toEqual([
      "cancel",
      "saveChanges",
    ]);
  });

  it("have the ⋮ menu of the page, right after Add Subscriber, with its one item", () => {
    expect(between(PAGE_CODE, 'data-tour="subscriber-add"', "<Menu")).toContain("<IconButton");
    const menu = between(PAGE_CODE, "<Menu", "</Menu>");
    expect(ids(menu, /text\.(\w+)/g)).toEqual(["deleteAll"]);
    expect(menu).toContain("color: 'error.main'");
  });

  checkPreviews("emailSubscribers", EMAIL_SUBSCRIBER_PREVIEWS);
  checkNoRecordData(EMAIL_SUBSCRIBER_PREVIEWS, ["add", "history", "more", "row", "actions", "empty"]);
});
