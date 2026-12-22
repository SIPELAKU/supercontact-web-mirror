import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { QUOTATION_TABLE } from "@/lib/tours/quotations";
import { MENU_STATUSES, QUOTATION_PREVIEWS, rowActionState } from "./QuotationPreviews";
import { checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const TABLE_CODE = readFileSync("components/quotation/QuotationTable.tsx", "utf8");
const ROW_ACTIONS_CODE = TABLE_CODE.slice(TABLE_CODE.indexOf("rowActions={["), TABLE_CODE.indexOf("entityLabel="));

/** The code of one row action in QuotationTable, from its id to the next one. */
const actionCode = (id: string) => ROW_ACTIONS_CODE.split(/id: "/).find((part) => part.startsWith(`${id}"`))!;

describe("the pictures of the Quotations guide", () => {
  // They are drawn, not photographed: a new column or action has to be added
  // to QUOTATION_TABLE too.
  it("have the columns and row actions of the real table", () => {
    const columns = Array.from(TABLE_CODE.matchAll(/header: text\.columns\.(\w+)/g), (m) => m[1]);
    expect(columns).toEqual(QUOTATION_TABLE.columns);

    const sortable = TABLE_CODE.split("header: text.columns.")
      .slice(1)
      .filter((column) => !column.split("\n    },")[0].includes("enableSorting: false"))
      .map((column) => column.match(/^\w+/)![0]);
    expect(sortable).toEqual(QUOTATION_TABLE.sortable);

    expect(Array.from(ROW_ACTIONS_CODE.matchAll(/id: "([\w-]+)"/g), (m) => m[1])).toEqual(QUOTATION_TABLE.rowActions);
  });

  // The menus are drawn by the same rules as the table's; this catches a
  // table that starts using a different rule for an action.
  it("decide each action of the menus with the rule the table uses", () => {
    const rules: Record<string, string> = {
      edit: "quotationEditBlockedReason",
      delete: "quotationDeleteBlockedReason",
      "submit-approval": "canSubmitForApproval",
      approve: "canDecideApproval",
      "reject-approval": "canDecideApproval",
      send: "canSendQuotation",
      revise: "canReviseQuotation",
      accept: "canDecideQuotation",
      reject: "canDecideQuotation",
    };
    for (const [id, rule] of Object.entries(rules)) expect(actionCode(id), id).toContain(rule);
    for (const id of ["view", "download-pdf"]) expect(actionCode(id), id).not.toMatch(/hidden:|quotation\w*Reason/);
  });

  it("show what a Draft and a Sent quotation offer", () => {
    const menu = (status: (typeof MENU_STATUSES)[number]) =>
      QUOTATION_TABLE.rowActions
        .map((id) => [id, rowActionState(id, status)] as const)
        .filter(([, state]) => state !== "hidden")
        .map(([id, state]) => (state === "disabled" ? `(${id})` : id));

    expect(menu("draft")).toEqual(["view", "edit", "submit-approval", "download-pdf", "delete"]);
    expect(menu("sent")).toEqual(["view", "(edit)", "send", "revise", "accept", "reject", "download-pdf", "(delete)"]);
  });

  checkPreviews("quotations", QUOTATION_PREVIEWS);
  checkNoRecordData(QUOTATION_PREVIEWS, ["add", "status", "actions", "empty"]);
});
