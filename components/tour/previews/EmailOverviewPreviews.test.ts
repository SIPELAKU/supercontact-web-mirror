import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { CAMPAIGN_STATUS_OPTIONS, canStopCampaign } from "@/lib/constants/campaign-status";
import {
  COMPOSER_BUTTONS,
  COMPOSER_FIELDS,
  EDITOR_TABS,
  EMAIL_OVERVIEW_PREVIEWS,
  EXAMPLE_STATUSES,
  RECIPIENT_SOURCES,
  STATUS_FLOW,
} from "./EmailOverviewPreviews";
import { between, checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8");
const DIR = "components/email-marketing/";
const PAGE_CODE = read(`${DIR}OverviewClient.tsx`);
const COMPOSER_CODE = read(`${DIR}campaigns/CampaignComposer.tsx`);
const EDITOR_CODE = read(`${DIR}campaigns/EmailTabbedEditor.tsx`);
const SOURCE_CODE = read(`${DIR}campaigns/RecipientSourceSelector.tsx`);

const ids = (code: string, pattern: RegExp) => Array.from(code.matchAll(pattern), (m) => m[1]);

describe("the pictures of the Email Marketing Overview guide", () => {
  // They are drawn, not photographed: a new field, button or status has to be
  // added to the picture too.
  it("have the fields and buttons of the New Campaign page, in its order", () => {
    const fields = ids(between(COMPOSER_CODE, "── Left: the email itself", "Sticky action bar"), /\{?text\.(subject|content|sendFrom|recipients)\}/g);
    expect(fields).toEqual(COMPOSER_FIELDS);
    // Create & Send on a new campaign; Save & Send is the same button when editing.
    const buttons = ids(between(COMPOSER_CODE, "Sticky action bar", "<ConfirmationPopup"), /text\.(cancel|saveDraft|createAndSend)\b/g);
    expect(buttons).toEqual(COMPOSER_BUTTONS);
  });

  it("have the editor's tabs and the recipient sources, with Mailing List chosen as at first", () => {
    // The tabs' own names, not the aria-label of the row.
    expect(ids(between(EDITOR_CODE, "<Tabs", "</Tabs>"), /\slabel=\{text\.(\w+)\}/g)).toEqual(EDITOR_TABS);
    expect(ids(between(SOURCE_CODE, "<RadioGroup", "</RadioGroup>"), /label=\{text\.(\w+)\}/g)).toEqual(RECIPIENT_SOURCES);
    expect(COMPOSER_CODE).toContain('recipientSource: "mailing_list",');
  });

  it("show every campaign status, and Stop sending only from those it works on", () => {
    const { start, sending, ends, stopped } = STATUS_FLOW;
    expect([start, ...sending, ...ends, stopped].sort()).toEqual([...CAMPAIGN_STATUS_OPTIONS].sort());
    expect(CAMPAIGN_STATUS_OPTIONS.filter(canStopCampaign)).toEqual(sending);
    expect(EXAMPLE_STATUSES.every((status) => CAMPAIGN_STATUS_OPTIONS.includes(status))).toBe(true);
    // The page shows the API's word on its chip, not a label of its own.
    expect(PAGE_CODE).toMatch(/label=\{campaign\.status\}\s*color=\{campaignStatusChipColor\(campaign\.status\)\}/);
  });

  it("show a date only on a Sent campaign, as the page does", () => {
    expect(PAGE_CODE).toMatch(/campaign\.sent_at\s*\?\s*formatText\(text\.sentAt/);
    expect(EXAMPLE_STATUSES.filter((status) => status === "Sent")).toHaveLength(1);
  });

  checkPreviews("emailOverview", EMAIL_OVERVIEW_PREVIEWS);
  checkNoRecordData(EMAIL_OVERVIEW_PREVIEWS, ["add", "status", "empty"], CAMPAIGN_STATUS_OPTIONS);
});
