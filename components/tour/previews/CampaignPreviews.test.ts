import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
  CAMPAIGN_STATUS,
  CAMPAIGN_STATUS_OPTIONS,
  canDeleteCampaign,
  canEditCampaign,
  canResendCampaign,
} from "@/lib/constants/campaign-status";
import { EMAIL_CAMPAIGN_TABLE } from "@/lib/tours/emailCampaigns";
import {
  ACTION_RULES,
  BULK_BUTTONS,
  EMAIL_CAMPAIGN_PREVIEWS,
  EXAMPLE_COLUMNS,
  EXPORT_CARDS,
  SUBSCRIBER_COLUMNS,
  SUBSCRIBER_STATUS_COLORS,
  VIEW_OPTIONS,
} from "./CampaignPreviews";
import { between, bulkButtonsIn, checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8");
const DIR = "components/email-marketing/campaigns/";
const PAGE_CODE = read(`${DIR}CampaignsClient.tsx`);
const TABLE_CODE = read(`${DIR}CampaignsTable.tsx`);
const DETAIL_CODE = read(`${DIR}CampaignDetailClient.tsx`);
const STATS_CODE = read(`${DIR}CampaignStatsPanel.tsx`);

const ids = (code: string, pattern: RegExp) => Array.from(code.matchAll(pattern), (m) => m[1]);

// SORTABLE_COLUMNS and DERIVED_SORT_KEYS of the API (app/repositories/campaign_repository.py).
// An unknown key is not refused: the list silently keeps its own order.
const API_SORT_KEYS = [
  "subject", "name", "status", "sent_at", "created_at", "total_target", "user_fullname", "delivered", "opened", "open_rate",
];

/** The table's columns, each as its code. */
const columnBlocks = () => between(TABLE_CODE, "const columns", "[text, language, locale]").split('id: "').slice(1);
/** The code of each row action, by its id. */
const rowActions = () =>
  Object.fromEntries(
    between(TABLE_CODE, "rowActions={(campaign) => [", "features={{")
      .split(/\{\r?\n/)
      .map((block) => [block.match(/id: "(\w+)"/)?.[1], block] as const)
      .filter(([id]) => id),
  );

describe("the pictures of the Campaigns guide", () => {
  // They are drawn, not photographed: a new column, button or action has to
  // be added to the picture too.
  it("have the columns of the real table, each sorted by the API", () => {
    const columns = columnBlocks();
    expect(columns.map((column) => column.match(/header: text\.columns\.(\w+)/)![1])).toEqual(EMAIL_CAMPAIGN_TABLE.columns);

    // The Sort picture lists every column: the page sends a column's id as it is, and each one is a key the API sorts by.
    expect(columns.join("")).not.toContain("enableSorting: false");
    expect(PAGE_CODE).toContain("const sortByParam = sortParam?.id;");
    columns.map((column) => column.match(/^(\w+)/)![1]).forEach((key) => expect(API_SORT_KEYS).toContain(key));
  });

  it("point at the four numbers of the first row, which sit side by side", () => {
    const columns = columnBlocks();
    const numbers = columns.filter((column) => column.includes("<Count first={row.index === 0}>"));
    expect(numbers.map((column) => column.match(/header: text\.columns\.(\w+)/)![1])).toEqual(EMAIL_CAMPAIGN_TABLE.numbers);
    const start = EMAIL_CAMPAIGN_TABLE.columns.indexOf(EMAIL_CAMPAIGN_TABLE.numbers[0]);
    expect(EMAIL_CAMPAIGN_TABLE.columns.slice(start, start + EMAIL_CAMPAIGN_TABLE.numbers.length)).toEqual(EMAIL_CAMPAIGN_TABLE.numbers);
  });

  it("have the row actions of the real table, shown and turned off by the same rules", () => {
    const actions = rowActions();
    expect(Object.keys(actions)).toEqual(EMAIL_CAMPAIGN_TABLE.rowActions);
    for (const [id, rule] of Object.entries(ACTION_RULES)) {
      const code = actions[id];
      if (rule.shows) expect(code).toContain(`!${rule.shows.name}(campaign.status)`);
      if (rule.on) {
        expect(code).toContain(`${rule.on.name}(row.status) ? false : text.${rule.reason}`);
      } else {
        expect(code).not.toContain("disabled");
      }
    }
    // Drawn red below a line, as the menu does with a destructive action.
    expect(actions.delete).toContain("destructive: true");
  });

  it("have the status filter of the real table, drawn as FilterPanel draws it", () => {
    const filters = between(TABLE_CODE, "filters={[", "renderBulkActions");
    expect(ids(filters, /id: "(\w+)"/g)).toEqual(["status"]);
    expect(filters).toContain("anyLabel: text.anyStatus");
    expect(filters).toContain("CAMPAIGN_STATUS_OPTIONS.map((v) => ({ value: v, label: v }))");
    // FilterPanel shows a list of up to six options as choices, a longer one as a dropdown.
    expect(CAMPAIGN_STATUS_OPTIONS.length).toBeLessThanOrEqual(6);
  });

  it("have the bulk buttons of the real table, in its order and look", () => {
    expect(bulkButtonsIn(TABLE_CODE, "primaryColumn")).toEqual(BULK_BUTTONS);
  });

  it("have the export and view menus of the real table", () => {
    const features = between(TABLE_CODE, "features={{", "}}");
    expect(features).toContain("export: { excel: true, csv: true }");
    expect(VIEW_OPTIONS).toEqual({
      density: /densityToggle: true/.test(features),
      fullScreen: /fullScreenToggle: true/.test(features),
    });
  });

  it("show five of the table's columns, in its order, in the example", () => {
    const positions = EXAMPLE_COLUMNS.map((id) => (EMAIL_CAMPAIGN_TABLE.columns as readonly string[]).indexOf(id));
    expect(positions.every((position) => position >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("have the campaign page of a Sent campaign: Delete only, the summary, the cards that download and the subscriber list", () => {
    // Resend and Edit show only when the status allows them, which Sent does not.
    expect(DETAIL_CODE).toContain("{canResendCampaign(campaign.status) && (");
    expect(DETAIL_CODE).toContain("{canEditCampaign(campaign.status) && (");
    expect(canResendCampaign(CAMPAIGN_STATUS.SENT)).toBe(false);
    expect(canEditCampaign(CAMPAIGN_STATUS.SENT)).toBe(false);
    expect(canDeleteCampaign(CAMPAIGN_STATUS.SENT)).toBe(true);
    expect(DETAIL_CODE).toContain("{text.actions.delete}");
    // A Draft does not stay on this page: it opens in the composer.
    expect(DETAIL_CODE).toContain("if (isDraft) router.replace(`/email-marketing/campaigns/${campaignId}/edit`)");

    expect(ids(between(STATS_CODE, "{text.status}", "<Alert"), /\{text\.(status|sentDate|totalTarget)\}/g)).toEqual([
      "status", "sentDate", "totalTarget",
    ]);
    // The first four cards, which download their subscribers; the picture leaves out the rates after them.
    const cards = between(STATS_CODE, "<Grid container spacing={2}>", "<ExportFormatMenu");
    expect(ids(cards, /title=\{text\.cards\.(\w+)\}/g).slice(0, EXPORT_CARDS.length)).toEqual(EXPORT_CARDS);
    expect(ids(cards, /exportProps\('(\w+)'\)/g)).toEqual(EXPORT_CARDS);
    expect(STATS_CODE).toContain("{text.preview}");
    expect(STATS_CODE).toContain("{text.subscribersStatus}");

    expect(ids(between(STATS_CODE, "const columns", "], [text]"), /header: text\.columns\.(\w+)/g)).toEqual(SUBSCRIBER_COLUMNS);
    for (const [status, color] of Object.entries(SUBSCRIBER_STATUS_COLORS)) {
      const from = STATS_CODE.slice(STATS_CODE.indexOf(`case '${status}':`));
      expect(from.match(/color = "(\w+)"/)![1], status).toBe(color);
    }
  });

  checkPreviews("emailCampaigns", EMAIL_CAMPAIGN_PREVIEWS);
  checkNoRecordData(EMAIL_CAMPAIGN_PREVIEWS, ["add", "status", "row", "actions", "empty"], [
    ...CAMPAIGN_STATUS_OPTIONS,
    ...Object.keys(SUBSCRIBER_STATUS_COLORS),
  ]);
});
