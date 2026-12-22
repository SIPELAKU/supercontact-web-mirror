import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { approvalChip } from "@/lib/constants/quotation-status";
import { APPROVAL_TABLE } from "@/lib/tours/quotationApprovals";
import { OUTCOMES, QUOTATION_APPROVAL_PREVIEWS } from "./QuotationApprovalPreviews";
import { checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const PAGE_CODE = readFileSync("components/quotation/QuotationApprovalsClient.tsx", "utf8");
const COLUMNS_CODE = PAGE_CODE.slice(PAGE_CODE.indexOf("const columns = useMemo"), PAGE_CODE.indexOf("if (!allowed)"));
const ROW_ACTIONS_CODE = PAGE_CODE.slice(PAGE_CODE.indexOf("rowActions={["), PAGE_CODE.indexOf("renderEmptyState="));

/** The code of one row action of the page, from its id to the next one. */
const actionCode = (id: string) => ROW_ACTIONS_CODE.split(/id: "/).find((part) => part.startsWith(`${id}"`))!;

describe("the pictures of the Quotation Approvals guide", () => {
  // They are drawn, not photographed: a new column or action has to be added
  // to APPROVAL_TABLE too.
  it("have the columns and row actions of the real table", () => {
    const columns = Array.from(COLUMNS_CODE.matchAll(/header: text\.columns\.(\w+)/g), (m) => m[1]);
    expect(columns).toEqual(APPROVAL_TABLE.columns);

    const sortable = COLUMNS_CODE.split("header: text.columns.")
      .slice(1)
      .filter((column) => !column.split("\n      },")[0].includes("enableSorting: false"))
      .map((column) => column.match(/^\w+/)![0]);
    expect(sortable).toEqual(APPROVAL_TABLE.sortable);

    expect(Array.from(ROW_ACTIONS_CODE.matchAll(/id: "([\w-]+)"/g), (m) => m[1])).toEqual(APPROVAL_TABLE.rowActions);
  });

  // The example draws the ⋮ menu on waiting rows only, Reject in red below a line.
  it("show the menu as the table has it", () => {
    for (const id of APPROVAL_TABLE.rowActions) expect(actionCode(id), id).toContain('hidden: (row) => row.status !== "pending"');
    expect(actionCode("reject")).toContain("destructive: true");
    expect(actionCode("approve")).not.toContain("destructive");
  });

  it("colour the status chips by the rule the table uses", () => {
    expect(COLUMNS_CODE).toContain("approvalChip(row.original.status, !!row.original.self_approved)");
    expect(approvalChip("approved", true)).toEqual({ label: "selfApproved", color: "warning" });
    expect(approvalChip("approved", false)).toEqual({ label: "approved", color: "success" });
  });

  // The picture of the statuses says what a decision does to the quotation;
  // the page's own box says the same.
  it.each(["id", "en"] as const)("say what a decision does to the quotation as the page does (%s)", (language) => {
    const { intro } = DICTIONARIES[language].quotations.approvals;
    const { statuses } = DICTIONARIES[language].quotations;
    expect(OUTCOMES.filter((o) => o.status === "approved").map((o) => o.quotation)).toEqual(["sent", "sent"]);
    expect(intro.approvedMeans).toContain(statuses.sent);
    expect(OUTCOMES.find((o) => o.status === "rejected")?.quotation).toBe("draft");
    expect(intro.rejectedMeans).toContain(statuses.draft);
  });

  // The window's sentence names the quotation, drawn as a bar in its place.
  it.each(["id", "en"] as const)("hide the quotation number in the window's sentence (%s)", (language) => {
    expect(DICTIONARIES[language].quotations.approvals.approveDescription.split("{number}")).toHaveLength(2);
  });

  checkPreviews("quotationApprovals", QUOTATION_APPROVAL_PREVIEWS);
  checkNoRecordData(QUOTATION_APPROVAL_PREVIEWS, Object.keys(QUOTATION_APPROVAL_PREVIEWS));
});
