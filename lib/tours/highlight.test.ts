import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MAX_STAGES } from "@/components/pipeline/stage-editor/stageRules";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { CAMPAIGN_STATUS_OPTIONS } from "@/lib/constants/campaign-status";
import { BROADCAST_TEMPLATE_APPROVAL_STATUSES } from "@/lib/types/whatsapp-marketing";
import { navLabel } from "@/lib/utils/language";
import { boxAround, findTargets, isPageBusy, sameBox, scrollToTargets, visibleSteps } from "./highlight";
import { LEADS_TOUR } from "./leads";
import { PIPELINE_EMPTY_TOUR, PIPELINE_TOUR } from "./pipeline";
import { PRODUCT_TOUR } from "./products";
import { QUOTATION_EMPTY_TOUR, QUOTATION_TOUR } from "./quotations";
import { QUOTATION_APPROVAL_EMPTY_TOUR, QUOTATION_APPROVAL_TOUR } from "./quotationApprovals";
import { SMART_CAPTURE_EMPTY_TOUR, SMART_CAPTURE_TOUR } from "./smartCapture";
import { CONTACT_EMPTY_TOUR, CONTACT_TOUR } from "./contacts";
import { WA_RECIPIENT_EMPTY_TOUR, WA_RECIPIENT_TOUR } from "./waRecipients";
import { WA_GROUP_EMPTY_TOUR, WA_GROUP_TOUR } from "./waGroups";
import { WA_BROADCAST_EMPTY_TOUR, WA_BROADCAST_TOUR } from "./waBroadcasts";
import { WA_TEMPLATE_EMPTY_TOUR, WA_TEMPLATE_TOUR } from "./waTemplates";
import { EMAIL_OVERVIEW_EMPTY_TOUR, EMAIL_OVERVIEW_TOUR } from "./emailOverview";
import { EMAIL_SUBSCRIBER_EMPTY_TOUR, EMAIL_SUBSCRIBER_TOUR } from "./emailSubscribers";
import { EMAIL_CAMPAIGN_EMPTY_TOUR, EMAIL_CAMPAIGN_TABLE, EMAIL_CAMPAIGN_TOUR } from "./emailCampaigns";
import { EMAIL_MAILING_LIST_EMPTY_TOUR, EMAIL_MAILING_LIST_TOUR } from "./emailMailingLists";
import { OMNICHANNEL_EMPTY_TOUR, OMNICHANNEL_TOUR } from "./omnichannel";
import { COMPANY_EMPTY_TOUR, COMPANY_TOUR } from "./companies";
import { DASHBOARD_EMPTY_TOUR, DASHBOARD_TOUR } from "./dashboard";
import { ANALYTICS_EMPTY_TOUR, ANALYTICS_TOUR } from "./analytics";
import { NOTE_EMPTY_TOUR, NOTE_TOUR } from "./notes";
import { formatText } from "@/lib/utils/language";
import { afterEvent, shouldAutoShow } from "./rules";
import type { TourDefinition } from "./types";

const WINDOW = { width: 1440, height: 900 };
const rect = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });

describe("boxAround", () => {
  it("puts one box around several elements", () => {
    const box = boxAround([rect(320, 230, 416, 271), rect(424, 231, 564, 270)], WINDOW);
    expect(box).toEqual({ x: 313, y: 223, width: 258, height: 55 });
  });

  it("cuts a row wider than its table to the part on screen", () => {
    const box = boxAround([rect(313, 344, 1900, 409)], WINDOW, rect(313, 279, 1407, 860));
    expect(box).toEqual({ x: 313, y: 337, width: 1094, height: 79 });
  });

  it("stays inside the window", () => {
    expect(boxAround([rect(0, -30, 1440, 1200)], WINDOW)).toEqual({ x: 4, y: 4, width: 1432, height: 892 });
  });

  it("is null when there is nothing to show", () => {
    expect(boxAround([], WINDOW)).toBeNull();
    expect(boxAround([rect(1500, 300, 1530, 330)], WINDOW)).toBeNull();
  });
});

it("sameBox tells a moved box from one that stayed", () => {
  const box = { x: 1, y: 2, width: 3, height: 4 };
  expect(sameBox(box, { ...box })).toBe(true);
  expect(sameBox(box, { ...box, y: 5 })).toBe(false);
  expect(sameBox(box, null)).toBe(false);
  expect(sameBox(null, null)).toBe(true);
});

describe("scrollToTargets", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("brings the last element into view before the first, so both show when they fit", () => {
    const scrolled: string[] = [];
    const element = (id: string) => ({
      id,
      style: { scrollMargin: "" },
      getClientRects: () => [{}],
      closest: () => null,
      scrollIntoView: () => scrolled.push(id),
    });
    // A row's bin icon and its ⋮, then the next row's.
    const found = [element("bin"), element("menu"), element("bin-2")];
    vi.stubGlobal("document", { querySelectorAll: () => found, body: { style: {} } });
    vi.stubGlobal("window", { innerWidth: 390, innerHeight: 844 });

    scrollToTargets({ id: "actions", targets: ["row-quick", "row-actions"], first: 2 }, true);
    expect(scrolled).toEqual(["menu", "bin"]);

    scrolled.length = 0;
    scrollToTargets({ id: "row", targets: ["table-row"], first: 1 }, true);
    expect(scrolled).toEqual(["bin"]);
  });

  it("brings a row to the top of a low laptop screen only for a step that asks for it", () => {
    const blocks: (ScrollLogicalPosition | undefined)[] = [];
    const row = {
      style: { scrollMargin: "" },
      getClientRects: () => [{}],
      closest: () => null,
      scrollIntoView: (options: ScrollIntoViewOptions) => blocks.push(options.block),
    };
    vi.stubGlobal("document", { querySelectorAll: () => [row], body: { style: {} } });
    const step = { id: "row", targets: ["table-row"], first: 1, startWhenSmall: true };

    vi.stubGlobal("window", { innerWidth: 1366, innerHeight: 650 });
    scrollToTargets(step, false);
    scrollToTargets({ ...step, startWhenSmall: undefined }, false);
    vi.stubGlobal("window", { innerWidth: 1440, innerHeight: 900 });
    scrollToTargets(step, false);
    expect(blocks).toEqual(["start", "nearest", "nearest"]);
  });
});

describe("findTargets", () => {
  const cards = ["a", "b", "c"].map((id) => ({ id, getClientRects: () => [{}] }));
  const ids = (step: Parameters<typeof findTargets>[0], window = WINDOW) => {
    vi.stubGlobal("document", { querySelectorAll: () => cards });
    vi.stubGlobal("window", { innerWidth: window.width, innerHeight: window.height });
    return findTargets(step).map((element) => element.id);
  };
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("takes only the first few when the step says so, and fewer in a small window", () => {
    const phone = { width: 390, height: 844 };
    const lowLaptop = { width: 1366, height: 650 };
    const step = { id: "stats", targets: ["pipeline-stat"] };
    expect(ids(step)).toEqual(["a", "b", "c"]);
    expect(ids(step, phone)).toEqual(["a", "b", "c"]);
    expect(ids({ ...step, first: 2 }, phone)).toEqual(["a", "b"]);
    expect(ids({ ...step, firstWhenSmall: 1 })).toEqual(["a", "b", "c"]);
    expect(ids({ ...step, firstWhenSmall: 1 }, phone)).toEqual(["a"]);
    expect(ids({ ...step, firstWhenSmall: 1 }, lowLaptop)).toEqual(["a"]);
  });

  it("takes the fallback ones only when none of its own is on screen", () => {
    const chat = { id: "chat", getClientRects: () => [{}] };
    const hiddenChat = { id: "chat", getClientRects: () => [] };
    const find = (onPage: { id: string; getClientRects: () => object[] }[]) => {
      vi.stubGlobal("document", {
        querySelectorAll: (selector: string) => (selector.includes("omni-chat") ? onPage : cards),
      });
      vi.stubGlobal("window", { innerWidth: 390, innerHeight: 844 });
      return findTargets({ id: "start", targets: ["omni-chat"], fallbackTargets: ["omni-contact"], first: 1 }).map(
        (element) => element.id,
      );
    };
    expect(find([chat])).toEqual(["chat"]);
    // A phone hides the chat area until a contact is chosen: the first contact instead.
    expect(find([hiddenChat])).toEqual(["a"]);
    expect(find([])).toEqual(["a"]);
  });
});

describe("isPageBusy", () => {
  class Field {}
  const isBusy = (page: { overflow?: string; hidden?: boolean; focused?: unknown; dialogs?: unknown[] }) => {
    vi.stubGlobal("HTMLInputElement", Field);
    vi.stubGlobal("HTMLTextAreaElement", Field);
    vi.stubGlobal("document", {
      hidden: !!page.hidden,
      activeElement: page.focused ?? null,
      body: { style: { overflow: page.overflow ?? "" } },
      querySelectorAll: () => page.dialogs ?? [],
    });
    return isPageBusy();
  };
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("lets the guide open on a page nobody is busy with", () => {
    expect(isBusy({})).toBe(false);
    expect(isBusy({ dialogs: [{ getClientRects: () => [] }] })).toBe(false);
  });

  it("holds it back while a window is open, the tab is hidden or the user is typing", () => {
    expect(isBusy({ dialogs: [{ getClientRects: () => [{}] }] })).toBe(true);
    // components/ui/dialog.tsx: no dialog role, only the locked page.
    expect(isBusy({ overflow: "hidden" })).toBe(true);
    expect(isBusy({ hidden: true })).toBe(true);
    expect(isBusy({ focused: new Field() })).toBe(true);
  });
});

describe("the Products guide", () => {
  const TOOLBAR = ["product-add", "table-filters", "table-search", "table-sort", "table-view"];
  const ROWS = ["table-row", "row-expand", "row-select", "row-actions"];
  const stepsWith = (names: string[]) =>
    visibleSteps(PRODUCT_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);

  it("has 10 steps for an Admin with products", () => {
    expect(stepsWith([...TOOLBAR, ...ROWS, "product-shortcuts"])).toEqual([
      "welcome", "shortcuts", "add", "filters", "search", "row", "variants", "select", "actions", "view",
    ]);
  });

  it("leaves out the shortcuts for Staff", () => {
    const steps = stepsWith([...TOOLBAR, ...ROWS]);
    expect(steps).toHaveLength(9);
    expect(steps).not.toContain("shortcuts");
  });

  // Only a product with variants has an arrow that opens something.
  it("leaves out the variants step when no product on the page has variants", () => {
    const steps = stepsWith([...TOOLBAR, ...ROWS.filter((name) => name !== "row-expand"), "product-shortcuts"]);
    expect(steps).toHaveLength(9);
    expect(steps).toContain("row");
    expect(steps).not.toContain("variants");
  });

  it("explains the rows in one step while there are no products", () => {
    expect(stepsWith([...TOOLBAR, "table-empty", "product-shortcuts"])).toEqual([
      "welcome", "shortcuts", "add", "filters", "search", "empty", "view",
    ]);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(PRODUCT_TOUR, ["components/product/ProductHeader.tsx", "components/product/ProductClient.tsx"]);
  });

  it.each(["id", "en"] as const)("names buttons as the page does (%s)", (language) => {
    const { products, table, tour } = DICTIONARIES[language];
    const text = tour.products;
    expect(text.filters.body).toContain(table.filters);
    expect(text.filters.body).toContain(products.statuses.active);
    expect(text.search.body).toContain(table.sort);
    expect(text.row.body).toContain(products.form.editTitle);
    expect(text.row.body).toContain(products.form.update);
    expect(text.select.body).toContain(products.rowActions.duplicate);
    expect(text.select.body).toContain(products.rowActions.archive);
    expect(text.actions.body).toContain(products.rowActions.edit);
    expect(tour.reopenHint).toContain(tour.button);
    expect(text.search.bodyPhone).not.toContain("/");
  });
});

describe("the Leads guide", () => {
  const TOOLBAR = ["lead-views", "lead-add", "table-filters", "table-search", "table-sort", "table-view"];
  const ROWS = ["table-row", "row-select", "row-actions"];
  const stepsWith = (names: string[]) =>
    visibleSteps(LEADS_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);

  it("has 9 steps with leads", () => {
    expect(stepsWith([...TOOLBAR, ...ROWS])).toEqual([
      "welcome", "views", "add", "filters", "search", "row", "select", "actions", "view",
    ]);
  });

  it("explains the rows in one step while there are no leads", () => {
    expect(stepsWith([...TOOLBAR, "table-empty"])).toEqual(["welcome", "views", "add", "filters", "search", "empty", "view"]);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(LEADS_TOUR, [
      "components/lead-management/lead-management.tsx",
      "components/lead-management/add-lead-form.tsx",
    ]);
  });

  it.each(["id", "en"] as const)("names buttons as the page does (%s)", (language) => {
    const { common, leads, table, tour } = DICTIONARIES[language];
    const text = tour.leads;
    expect(text.views.body).toContain(leads.views.table);
    expect(text.views.body).toContain(leads.views.kanban);
    expect(text.views.preview).toContain(leads.views.kanban);
    expect(text.add.preview).toContain(leads.add);
    expect(text.filters.body).toContain(table.filters);
    expect(text.filters.body).toContain(leads.table.filters.channel);
    expect(text.search.body).toContain(table.sort);
    expect(text.row.body).toContain(leads.form.detailTitle);
    expect(text.row.body).toContain(leads.form.update);
    expect(text.select.body).toContain(common.actions.delete);
    expect(text.actions.body).toContain(common.actions.delete);
    expect(text.search.bodyPhone).not.toContain("/");
  });
});

describe("the Pipeline guide", () => {
  const PAGE = ["pipeline-stat", "pipeline-filters", "pipeline-search", "pipeline-add"];
  const DEALS = ["stage-header", "deal-card", "deal-move"];
  const stepsWith = (names: string[]) =>
    visibleSteps(PIPELINE_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);

  it("has 10 steps for an Admin with deals", () => {
    expect(stepsWith([...PAGE, ...DEALS, "pipeline-stages", "stage-menu"])).toEqual([
      "welcome", "stats", "filters", "search", "stages", "add", "column", "stageMenu", "card", "move",
    ]);
  });

  it("leaves out managing the stages for everyone else", () => {
    expect(stepsWith([...PAGE, ...DEALS])).toEqual([
      "welcome", "stats", "filters", "search", "add", "column", "card", "move",
    ]);
  });

  it("shows where the deals will appear instead of the columns and cards while there are none", () => {
    expect(stepsWith([...PAGE, "deal-empty", "pipeline-stages"])).toEqual([
      "welcome", "stats", "filters", "search", "stages", "add", "empty",
    ]);
    expect(stepsWith([...PAGE, "deal-empty"])).toHaveLength(6);
  });

  it("leaves out moving a deal when every deal is Won or Lost", () => {
    const steps = stepsWith([...PAGE, "stage-header", "deal-card"]);
    expect(steps).toContain("card");
    expect(steps).not.toContain("move");
  });

  describe("after it was seen on a board without deals", () => {
    const now = Date.parse("2026-12-21T08:00:00Z");
    const { key } = PIPELINE_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are deals, for the steps that were not there", () => {
      const seen = after("completed", PIPELINE_EMPTY_TOUR);
      expect(shouldAutoShow(seen, PIPELINE_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, PIPELINE_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the board is empty again", () => {
      expect(shouldAutoShow(after("dismissed", PIPELINE_EMPTY_TOUR), PIPELINE_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", PIPELINE_TOUR), PIPELINE_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("points only at anchors that exist in the page's code", () => {
    const board = "components/pipeline/pipeline-board/";
    expectAnchorsInCode(PIPELINE_TOUR, [
      "components/pipeline/PipelineStats.tsx",
      `${board}PipelineBoard.tsx`,
      `${board}SortableDeal.tsx`,
    ]);
  });

  it.each(["id", "en"] as const)("names buttons as the page does (%s)", (language) => {
    const { dealForm, leads, pipeline, stageEditor, tour } = DICTIONARIES[language];
    const text = tour.pipeline;
    expect(text.stats.body).toContain(pipeline.stats.totalValue);
    expect(text.stats.body).toContain(pipeline.stats.averageDealSize);
    expect(text.stats.body).toContain(pipeline.stats.winRate);
    expect(text.filters.body).toContain(pipeline.filters.expired);
    expect(text.stages.body).toContain(stageEditor.manage.title);
    expect(text.stages.body).toContain(stageEditor.required);
    expect(text.stages.body).toMatch(new RegExp(`\\b${MAX_STAGES}\\b`));
    expect(text.add.body).toContain(pipeline.addDeal);
    expect(text.add.preview).toContain(pipeline.addDeal);
    expect(text.add.body).toContain(leads.statuses.Contacted);
    expect(text.add.body).toContain(leads.statuses.Qualified);
    expect(text.column.body).toContain(pipeline.column.loadMore);
    expect(text.stageMenu.body).toContain(stageEditor.menu.edit);
    expect(text.stageMenu.body).toContain(stageEditor.menu.delete);
    expect(text.card.body).toContain(dealForm.update.title);
    expect(text.card.body).toContain(dealForm.update.submit);
    expect(text.card.body).toContain(pipeline.card.expired);
    expect(text.move.bodyPhone).toContain(dealForm.fields.dealStage);
    expect(text.move.bodyPhone).toContain(dealForm.update.submit);
  });
});

describe("the Quotations guide", () => {
  const TOOLBAR = ["quotation-add", "table-filters", "table-search", "table-sort", "table-view"];
  const stepsWith = (names: string[]) =>
    visibleSteps(QUOTATION_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);

  it("has 7 steps with quotations, the same for every role", () => {
    expect(stepsWith([...TOOLBAR, "quotation-status", "row-actions"])).toEqual([
      "welcome", "add", "filters", "search", "status", "actions", "view",
    ]);
  });

  it("shows where the quotations will appear instead of the rows while there are none", () => {
    expect(stepsWith([...TOOLBAR, "table-empty"])).toEqual(["welcome", "add", "filters", "search", "empty", "view"]);
  });

  describe("after it was seen on an empty list", () => {
    const now = Date.parse("2026-12-22T08:00:00Z");
    const { key } = QUOTATION_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are quotations", () => {
      const seen = after("completed", QUOTATION_EMPTY_TOUR);
      expect(shouldAutoShow(seen, QUOTATION_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, QUOTATION_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the list is empty again", () => {
      expect(shouldAutoShow(after("dismissed", QUOTATION_EMPTY_TOUR), QUOTATION_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", QUOTATION_TOUR), QUOTATION_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(QUOTATION_TOUR, ["components/quotation/QuotationClient.tsx", "components/quotation/QuotationTable.tsx"]);
  });

  it.each(["id", "en"] as const)("names buttons and statuses as the page does (%s)", (language) => {
    const { quotationForm, quotations, table, tour } = DICTIONARIES[language];
    const text = tour.quotations;
    const { actions, statuses } = quotations;
    expect(text.add.body).toContain(quotations.create);
    expect(text.add.preview).toContain(quotations.create);
    for (const button of [quotationForm.buttons.saveDraft, quotationForm.buttons.sendToCustomer]) {
      expect(text.add.body).toContain(button);
      expect(text.add.bodyPhone).toContain(button);
    }
    expect(text.filters.body).toContain(table.filters);
    expect(text.search.body).toContain(table.sort);
    expect(text.search.bodyPhone).not.toContain("/");
    for (const status of Object.values(statuses)) expect(text.status.body).toContain(status);
    for (const label of [actions.view, actions.downloadPdf, actions.approve, actions.reject, statuses.draft, statuses.sent, statuses.pending_approval]) {
      expect(text.actions.body).toContain(label);
    }
    expect(text.empty.body).toContain(actions.send);
    expect(text.empty.body).toContain(actions.downloadPdf);
  });
});

describe("the Quotation Approvals guide", () => {
  const TOOLBAR = ["table-filters", "table-search", "table-sort", "table-view"];
  const stepsWith = (names: string[]) =>
    visibleSteps(QUOTATION_APPROVAL_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map(
      (step) => step.id,
    );

  it("has 7 steps with waiting requests", () => {
    expect(stepsWith([...TOOLBAR, "table-row", "approval-status", "row-actions"])).toEqual([
      "welcome", "filters", "search", "check", "status", "actions", "view",
    ]);
  });

  it("leaves out the ⋮ step when only decided requests are listed (they have no menu)", () => {
    expect(stepsWith([...TOOLBAR, "table-row", "approval-status"])).toEqual([
      "welcome", "filters", "search", "check", "status", "view",
    ]);
  });

  it("shows where the requests will appear instead of the rows while there are none", () => {
    expect(stepsWith([...TOOLBAR, "table-empty"])).toEqual(["welcome", "filters", "search", "empty", "view"]);
  });

  describe("after it was seen on an empty queue", () => {
    const now = Date.parse("2026-12-22T08:00:00Z");
    const { key } = QUOTATION_APPROVAL_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when a request comes in", () => {
      const seen = after("completed", QUOTATION_APPROVAL_EMPTY_TOUR);
      expect(shouldAutoShow(seen, QUOTATION_APPROVAL_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, QUOTATION_APPROVAL_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the queue is empty again", () => {
      expect(shouldAutoShow(after("dismissed", QUOTATION_APPROVAL_EMPTY_TOUR), QUOTATION_APPROVAL_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", QUOTATION_APPROVAL_TOUR), QUOTATION_APPROVAL_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR].map((tour) => tour.key);
    expect(keys).not.toContain(QUOTATION_APPROVAL_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(QUOTATION_APPROVAL_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(QUOTATION_APPROVAL_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(QUOTATION_APPROVAL_TOUR, ["components/quotation/QuotationApprovalsClient.tsx"]);
  });

  it.each(["id", "en"] as const)("names buttons, columns and statuses as the page does (%s)", (language) => {
    const { quotations, table, tour } = DICTIONARIES[language];
    const text = tour.quotationApprovals;
    const { actions, approvals } = quotations;
    const { statuses } = approvals;

    for (const label of [table.filters, approvals.includeDecided, statuses.pending, statuses.approved, statuses.rejected, statuses.cancelled]) {
      expect(text.filters.body).toContain(label);
    }
    expect(text.filters.preview).toContain(table.filters);
    expect(text.search.body).toContain(table.sort);
    expect(text.search.preview).toContain(table.sort);
    expect(text.search.bodyPhone).not.toContain("/");
    for (const label of [approvals.columns.trigger, approvals.columns.worstDiscount, approvals.columns.lowestMargin, ...Object.values(approvals.reasons)]) {
      expect(text.check.body).toContain(label);
    }
    for (const label of [...Object.values(statuses), approvals.selfApproved, quotations.statuses.sent, quotations.statuses.draft]) {
      expect(text.status.body).toContain(label);
    }
    for (const label of [actions.approve, actions.reject, statuses.pending]) {
      expect(text.actions.body).toContain(label);
      expect(text.empty.body).toContain(label);
    }
    expect(text.view.preview).toContain(table.viewOptions);
  });
});

describe("the Smart Capture guide", () => {
  const TOP = ["capture-stats", "capture-add", "capture-tabs", "table-search", "table-sort"];
  const stepsWith = (names: string[]) =>
    visibleSteps(SMART_CAPTURE_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map(
      (step) => step.id,
    );

  it("has 9 steps with lead magnets in the open tab", () => {
    expect(stepsWith([...TOP, "table-row", "capture-status", "row-select", "row-actions"])).toEqual([
      "welcome", "stats", "add", "tabs", "search", "row", "status", "select", "actions",
    ]);
  });

  it("shows where the lead magnets will appear instead of the rows while the tab is empty", () => {
    expect(stepsWith([...TOP, "table-empty"])).toEqual(["welcome", "stats", "add", "tabs", "search", "empty"]);
  });

  describe("after it was seen on an empty tab", () => {
    const now = Date.parse("2026-12-22T08:00:00Z");
    const { key } = SMART_CAPTURE_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are lead magnets", () => {
      const seen = after("completed", SMART_CAPTURE_EMPTY_TOUR);
      expect(shouldAutoShow(seen, SMART_CAPTURE_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, SMART_CAPTURE_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the tab is empty again", () => {
      expect(shouldAutoShow(after("dismissed", SMART_CAPTURE_EMPTY_TOUR), SMART_CAPTURE_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", SMART_CAPTURE_TOUR), SMART_CAPTURE_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR].map((tour) => tour.key);
    expect(keys).not.toContain(SMART_CAPTURE_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(SMART_CAPTURE_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(SMART_CAPTURE_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(SMART_CAPTURE_TOUR, [
      "components/smart-capture/SmartCaptureClient.tsx",
      "components/smart-capture/LeadMagnetsTable.tsx",
    ]);
  });

  it.each(["id", "en"] as const)("names buttons, tabs and numbers as the page does (%s)", (language) => {
    const { smartCapture, table, tour } = DICTIONARIES[language];
    const text = tour.smartCapture;
    const { editor, list } = smartCapture;
    // "1. Atur Hadiah" is "Atur Hadiah" in a sentence.
    const parts = Object.values(editor.steps).map((step) => step.replace(/^\d+\. /, ""));
    // "Ubah Status ({count})" is "Ubah Status".
    const updateStatus = list.updateStatusCount.replace(/ \(\{count\}\)$/, "");

    for (const label of [smartCapture.totalViews, list.validatedLeads, smartCapture.conversionRate]) {
      expect(text.stats.body).toContain(label);
    }
    for (const label of [list.add, ...parts, editor.saveDraft, editor.publish]) expect(text.add.body).toContain(label);
    for (const label of [...parts, editor.saveDraft, editor.publish]) expect(text.add.bodyPhone).toContain(label);
    expect(text.add.preview).toContain(list.add);
    expect(text.tabs.body).toContain(list.tabs.active);
    expect(text.tabs.body).toContain(list.tabs.inactive);
    expect(text.search.body).toContain(table.sort);
    expect(text.search.preview).toContain(table.sort);
    expect(text.search.bodyPhone).not.toContain("/");
    for (const label of [smartCapture.setActive, smartCapture.setInactive, list.duplicate]) {
      expect(text.status.body).toContain(label);
    }
    for (const label of [list.duplicate, updateStatus, list.delete]) expect(text.select.body).toContain(label);
    for (const label of [list.duplicate, list.delete]) expect(text.actions.body).toContain(label);
    expect(text.empty.body).toContain(list.tabs.inactive);
  });
});

describe("the Contacts guide", () => {
  const TOOLBAR = [
    "contact-add", "contact-import", "contact-history", "table-filters", "table-search", "table-sort", "table-view",
  ];
  const stepsWith = (names: string[]) =>
    visibleSteps(CONTACT_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);

  it("has 10 steps with contacts", () => {
    expect(stepsWith([...TOOLBAR, "table-row", "row-select", "row-actions"])).toEqual([
      "welcome", "add", "import", "history", "filters", "search", "row", "select", "actions", "view",
    ]);
  });

  it("shows where the contacts will appear instead of the rows while there are none", () => {
    expect(stepsWith([...TOOLBAR, "table-empty"])).toEqual([
      "welcome", "add", "import", "history", "filters", "search", "empty", "view",
    ]);
  });

  describe("after it was seen without contacts", () => {
    const now = Date.parse("2026-12-22T08:00:00Z");
    const { key } = CONTACT_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are contacts", () => {
      const seen = after("completed", CONTACT_EMPTY_TOUR);
      expect(shouldAutoShow(seen, CONTACT_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, CONTACT_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the list is empty again", () => {
      expect(shouldAutoShow(after("dismissed", CONTACT_EMPTY_TOUR), CONTACT_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", CONTACT_TOUR), CONTACT_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR, SMART_CAPTURE_TOUR].map(
      (tour) => tour.key,
    );
    expect(keys).not.toContain(CONTACT_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(CONTACT_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(CONTACT_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(CONTACT_TOUR, ["components/contact/ContactClient.tsx", "components/contact/ContactTable.tsx"]);
  });

  it.each(["id", "en"] as const)("names buttons, steps and tabs as the page does (%s)", (language) => {
    const { common, contactDetail, contacts, importHistory, importWizard, saveAs, table, tour } = DICTIONARIES[language];
    const text = tour.contacts;
    const { bulk, commercial, filters, toolbar } = contacts;
    // "Duplikat ({count})" is "Duplikat" in a sentence.
    const word = (label: string) => label.replace(/ \(\{count\}\)$/, "");

    for (const label of [toolbar.addContact, contacts.form.name, commercial.title, commercial.customerType, commercial.region]) {
      expect(text.add.body).toContain(label);
    }
    expect(text.add.body).toContain(contacts.duplicate.merge);
    expect(text.add.bodyPhone).toContain(contacts.duplicate.merge);
    expect(text.add.bodyPhone).not.toContain(toolbar.addContact);
    expect(text.add.preview).toContain(toolbar.addContact);

    for (const label of [...Object.values(importWizard.steps), importWizard.upload.template]) {
      expect(text.import.body).toContain(label);
    }
    expect(text.import.preview).toContain(toolbar.import);

    expect(text.history.title).toBe(toolbar.importHistory);
    expect(text.history.preview).toContain(toolbar.importHistory);
    const { review, stop, rollback } = importHistory.actions;
    for (const label of [importHistory.statuses["Waiting for Review"], review, stop, rollback]) {
      expect(text.history.body).toContain(label);
    }

    for (const label of [table.filters, filters.source, filters.customerType, filters.region, filters.tag]) {
      expect(text.filters.body).toContain(label);
    }
    expect(text.search.body).toContain(table.sort);
    expect(text.search.preview).toContain(table.sort);
    expect(text.search.bodyPhone).not.toContain("/");

    for (const label of [...Object.values(contactDetail.tabs), contactDetail.header.edit]) {
      expect(text.row.body).toContain(label);
    }
    for (const label of [bulk.tag, bulk.saveAs, bulk.duplicate, bulk.delete, bulk.deleteAll].map(word)) {
      expect(text.select.body).toContain(label);
    }
    expect(text.select.body).toContain(saveAs.targets.subscriber);
    expect(text.select.body).toContain(saveAs.targets.recipient);
    for (const label of [common.actions.edit, common.actions.duplicate, common.actions.delete]) {
      expect(text.actions.body).toContain(label);
    }
  });
});

describe("the Recipients guide", () => {
  // No filters on this page.
  const TOOLBAR = ["recipient-add", "recipient-import", "recipient-history", "table-search", "table-sort", "table-view"];
  const stepsWith = (names: string[]) =>
    visibleSteps(WA_RECIPIENT_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);

  it("has 9 steps with recipients", () => {
    expect(stepsWith([...TOOLBAR, "table-row", "row-select", "row-quick", "row-actions"])).toEqual([
      "welcome", "add", "import", "history", "search", "row", "select", "actions", "view",
    ]);
  });

  it("shows where the recipients will appear instead of the rows while there are none", () => {
    expect(stepsWith([...TOOLBAR, "table-empty"])).toEqual(["welcome", "add", "import", "history", "search", "empty", "view"]);
  });

  it("points at the first row's bin icon and its ⋮, which come in that order", () => {
    const step = WA_RECIPIENT_TOUR.steps.find((s) => s.id === "actions")!;
    expect(step.targets).toEqual(["row-quick", "row-actions"]);
    // `first: 2` takes the first two in the page's order: one pinned icon per row (RecipientPreviews.test), then ⋮.
    expect(step.first).toBe(2);
    const cell = readFileSync("components/ui/super-table/components/RowActionsCell.tsx", "utf8");
    expect(cell.indexOf('data-tour="row-quick"')).toBeGreaterThan(-1);
    expect(cell.indexOf('data-tour="row-quick"')).toBeLessThan(cell.indexOf('data-tour="row-actions"'));
  });

  describe("after it was seen without recipients", () => {
    const now = Date.parse("2026-12-22T08:00:00Z");
    const { key } = WA_RECIPIENT_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are recipients", () => {
      const seen = after("completed", WA_RECIPIENT_EMPTY_TOUR);
      expect(shouldAutoShow(seen, WA_RECIPIENT_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, WA_RECIPIENT_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the list is empty again", () => {
      expect(shouldAutoShow(after("dismissed", WA_RECIPIENT_EMPTY_TOUR), WA_RECIPIENT_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", WA_RECIPIENT_TOUR), WA_RECIPIENT_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [
      PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR, SMART_CAPTURE_TOUR, CONTACT_TOUR,
    ].map((tour) => tour.key);
    expect(keys).not.toContain(WA_RECIPIENT_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(WA_RECIPIENT_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(WA_RECIPIENT_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(WA_RECIPIENT_TOUR, [
      "components/whatsapp-marketing/recipients/RecipientsClient.tsx",
      "components/whatsapp-marketing/recipients/RecipientsTable.tsx",
    ]);
  });

  it.each(["id", "en"] as const)("names buttons, steps and menus as the page does (%s)", (language) => {
    const dictionary = DICTIONARIES[language];
    const { importHistory, importWizard, saveAs, table, tour, waRecipients } = dictionary;
    const text = tour.waRecipients;
    const { bulk, actions, form } = waRecipients;
    // "Duplikat ({count})" is "Duplikat" in a sentence.
    const word = (label: string) => label.replace(/ \(\{count\}\)$/, "");

    for (const label of [waRecipients.add, form.manual, form.fromContacts, form.fields.name, form.fields.phone]) {
      expect(text.add.body).toContain(label);
    }
    expect(text.add.bodyPhone).toContain(form.fromContacts);
    expect(text.add.bodyPhone).not.toContain(waRecipients.add);
    expect(text.add.preview).toContain(waRecipients.add);

    for (const label of [...Object.values(importWizard.steps), importWizard.upload.template, form.fields.name, form.fields.phone]) {
      expect(text.import.body).toContain(label);
    }
    expect(text.import.preview).toContain(waRecipients.import);

    expect(text.history.title).toBe(waRecipients.importHistory);
    expect(text.history.preview).toContain(waRecipients.importHistory);
    const { review, stop, rollback } = importHistory.actions;
    for (const label of [importHistory.statuses["Waiting for Review"], review, stop, rollback]) {
      expect(text.history.body).toContain(label);
    }

    expect(text.search.body).toContain(table.sort);
    expect(text.search.preview).toContain(table.sort);
    expect(text.search.bodyPhone).not.toContain("/");

    expect(text.row.body).toContain(form.editTitle);
    expect(text.row.body).toContain(navLabel(dictionary, "Groups"));
    expect(text.row.body).toContain(navLabel(dictionary, "Contacts"));
    // People are put in a group and taken out of it on the group's page, not on the contact's WhatsApp tab.
    expect(text.row.body).not.toContain(dictionary.contactDetail.tabs.whatsapp);
    for (const label of [bulk.saveAs, bulk.duplicate, bulk.delete, bulk.deleteAll].map(word)) {
      expect(text.select.body).toContain(label);
    }
    expect(text.select.body).toContain(saveAs.targets.subscriber);
    expect(text.select.body).toContain(saveAs.targets.contact);
    for (const label of [actions.edit, actions.duplicate, actions.delete]) {
      expect(text.actions.body).toContain(label);
    }
  });
});

describe("the Templates guide", () => {
  const TOOLBAR = ["template-create", "table-filters", "table-search", "table-sort", "table-view"];
  const ROWS = ["template-status", "table-row", "row-select", "row-actions"];
  const stepsWith = (names: string[]) =>
    visibleSteps(WA_TEMPLATE_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);

  it("has 9 steps with templates and one WhatsApp account", () => {
    expect(stepsWith([...TOOLBAR, ...ROWS])).toEqual([
      "welcome", "create", "filters", "search", "status", "row", "select", "actions", "view",
    ]);
  });

  it("starts with the account picker when the company has several accounts", () => {
    expect(stepsWith(["template-account", ...TOOLBAR, ...ROWS])).toEqual([
      "welcome", "account", "create", "filters", "search", "status", "row", "select", "actions", "view",
    ]);
  });

  it("shows where the templates will appear instead of the rows while there are none", () => {
    expect(stepsWith([...TOOLBAR, "table-empty"])).toEqual(["welcome", "create", "filters", "search", "empty", "view"]);
  });

  it("has no guide without a WhatsApp account", () => {
    // The page cannot be used yet: BroadcastTemplatesClient waits for an account and hides the Guide button.
    const client = readFileSync("components/whatsapp-marketing/templates/BroadcastTemplatesClient.tsx", "utf8");
    expect(client).toMatch(/const hasLoaded = [^;]*accounts\.length > 0/);
    expect(client).toMatch(/titleAction=\{tour\.enabled && !noAccount && <TourButton/);
  });

  describe("after it was seen without templates", () => {
    const now = Date.parse("2026-12-22T08:00:00Z");
    const { key } = WA_TEMPLATE_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are templates", () => {
      const seen = after("completed", WA_TEMPLATE_EMPTY_TOUR);
      expect(shouldAutoShow(seen, WA_TEMPLATE_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, WA_TEMPLATE_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the list is empty again", () => {
      expect(shouldAutoShow(after("dismissed", WA_TEMPLATE_EMPTY_TOUR), WA_TEMPLATE_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", WA_TEMPLATE_TOUR), WA_TEMPLATE_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [
      PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR, SMART_CAPTURE_TOUR, CONTACT_TOUR,
      WA_RECIPIENT_TOUR,
    ].map((tour) => tour.key);
    expect(keys).not.toContain(WA_TEMPLATE_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(WA_TEMPLATE_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(WA_TEMPLATE_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(WA_TEMPLATE_TOUR, [
      "components/whatsapp-marketing/templates/BroadcastTemplatesClient.tsx",
      "components/whatsapp-marketing/templates/BroadcastTemplatesTable.tsx",
    ]);
  });

  it.each(["id", "en"] as const)("names buttons, fields, statuses and menus as the pages do (%s)", (language) => {
    const { table, tour, waTemplateForm, waTemplates } = DICTIONARIES[language];
    const text = tour.waTemplates;
    const { general, contentType, form, preview } = waTemplateForm;
    const { detail, filters, bulk, actions } = waTemplates;
    // "Duplikat ({count})" is "Duplikat" in a sentence; "+ Tambah Variabel" is "Tambah Variabel".
    const word = (label: string) => label.replace(/ \(\{count\}\)$/, "").replace(/^\+ /, "");

    expect(text.account.title).toBe(waTemplates.account);
    for (const label of [waTemplates.create, general.name, general.language, contentType.title, word(form.addVariable), preview.title]) {
      expect(text.create.body).toContain(label);
    }
    expect(text.create.bodyPhone).not.toContain(waTemplates.create);
    expect(text.create.bodyPhone).not.toContain(preview.title);
    expect(text.create.preview).toContain(waTemplates.create);

    expect(text.filters.body).toContain(filters.approvalStatus);
    expect(text.filters.body).toContain(filters.language);

    expect(text.search.body).toContain(table.sort);
    expect(text.search.preview).toContain(table.sort);
    expect(text.search.bodyPhone).not.toContain("/");

    // The statuses are the API's words, the same in every language.
    for (const status of BROADCAST_TEMPLATE_APPROVAL_STATUSES) {
      expect(text.status.body).toContain(status);
    }

    for (const label of [detail.titleView, detail.info.edit, detail.category, detail.submit, detail.info.refresh]) {
      expect(text.row.body.toLowerCase()).toContain(label.toLowerCase());
    }
    expect(text.row.preview).toContain(detail.info.edit);

    for (const label of [bulk.duplicate, bulk.delete].map(word)) {
      expect(text.select.body).toContain(label);
    }
    for (const label of [actions.duplicate, actions.delete, "_duplicate", "Not submitted", "Approved"]) {
      expect(text.actions.body).toContain(label);
    }
  });
});

describe("the Groups guide", () => {
  const TOOLBAR = ["group-add", "table-search", "table-sort", "table-view"];
  const ROWS = ["group-count", "table-row", "row-select", "row-actions"];
  const stepsWith = (names: string[]) =>
    visibleSteps(WA_GROUP_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);

  it("has 8 steps with groups", () => {
    expect(stepsWith([...TOOLBAR, ...ROWS])).toEqual([
      "welcome", "add", "search", "count", "row", "select", "actions", "view",
    ]);
  });

  it("shows where the groups will appear instead of the rows while there are none", () => {
    expect(stepsWith([...TOOLBAR, "table-empty"])).toEqual(["welcome", "add", "search", "empty", "view"]);
  });

  describe("after it was seen without groups", () => {
    const now = Date.parse("2026-12-22T08:00:00Z");
    const { key } = WA_GROUP_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are groups", () => {
      const seen = after("completed", WA_GROUP_EMPTY_TOUR);
      expect(shouldAutoShow(seen, WA_GROUP_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, WA_GROUP_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the list is empty again", () => {
      expect(shouldAutoShow(after("dismissed", WA_GROUP_EMPTY_TOUR), WA_GROUP_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", WA_GROUP_TOUR), WA_GROUP_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [
      PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR, SMART_CAPTURE_TOUR, CONTACT_TOUR,
      WA_RECIPIENT_TOUR, WA_TEMPLATE_TOUR,
    ].map((tour) => tour.key);
    expect(keys).not.toContain(WA_GROUP_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(WA_GROUP_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(WA_GROUP_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(WA_GROUP_TOUR, [
      "components/whatsapp-marketing/group-broadcasting/GroupBroadcastingClient.tsx",
      "components/whatsapp-marketing/group-broadcasting/GroupBroadcastingTable.tsx",
    ]);
  });

  it.each(["id", "en"] as const)("names buttons, tabs, menus and pages as the app does (%s)", (language) => {
    const dictionary = DICTIONARIES[language];
    const { table, tour, waGroups, waBroadcasts, waRecipients } = dictionary;
    const text = tour.waGroups;
    const { form, detail, bulk, actions } = waGroups;
    // "Duplikat ({count})" is "Duplikat" in a sentence.
    const word = (label: string) => label.replace(/ \(\{count\}\)$/, "");

    // Where a group is used: the audience of a new broadcast.
    for (const label of [navLabel(dictionary, "Broadcasts"), waBroadcasts.form.audience, waBroadcasts.form.groups]) {
      expect(text.welcome.body).toContain(label);
    }

    for (const label of [waGroups.add, form.name, form.create]) {
      expect(text.add.body).toContain(label);
    }
    expect(text.add.preview).toContain(waGroups.add);

    expect(text.search.body).toContain(table.sort);
    expect(text.search.preview).toContain(table.sort);
    expect(text.search.bodyPhone).not.toContain("/");

    // The number counts, and a broadcast reaches, only who is still on the Recipients list.
    expect(text.count.body).toContain(navLabel(dictionary, "Recipients"));

    for (const label of [
      detail.tabs.recipients, detail.tabs.campaigns, detail.addRecipient, waRecipients.form.manual, waRecipients.form.fromContacts,
      detail.import, detail.importHistory, ...Object.values(waBroadcasts.metrics),
      // Ticked people are taken out of the group with this button, and stay on the Recipients list.
      word(detail.bulk.remove), navLabel(dictionary, "Recipients"),
    ]) {
      expect(text.row.body).toContain(label);
    }

    for (const label of [bulk.duplicate, bulk.delete].map(word)) {
      expect(text.select.body).toContain(label);
    }
    for (const label of [actions.duplicate, actions.edit, actions.delete, "(duplicate)"]) {
      expect(text.actions.body).toContain(label);
    }
  });
});

describe("the Broadcasts guide", () => {
  const TOOLBAR = ["broadcast-create", "table-filters", "table-search", "table-sort", "table-view"];
  const ROWS = ["broadcast-status", "broadcast-stats", "table-row", "row-select", "row-actions"];
  const stepsWith = (names: string[]) =>
    visibleSteps(WA_BROADCAST_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);

  it("has 10 steps with broadcasts", () => {
    expect(stepsWith([...TOOLBAR, ...ROWS])).toEqual([
      "welcome", "create", "filters", "search", "status", "stats", "row", "select", "actions", "view",
    ]);
  });

  it("shows where the broadcasts will appear instead of the rows while there are none", () => {
    expect(stepsWith([...TOOLBAR, "table-empty"])).toEqual(["welcome", "create", "filters", "search", "empty", "view"]);
  });

  describe("after it was seen without broadcasts", () => {
    const now = Date.parse("2026-12-23T08:00:00Z");
    const { key } = WA_BROADCAST_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are broadcasts", () => {
      const seen = after("completed", WA_BROADCAST_EMPTY_TOUR);
      expect(shouldAutoShow(seen, WA_BROADCAST_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, WA_BROADCAST_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the list is empty again", () => {
      expect(shouldAutoShow(after("dismissed", WA_BROADCAST_EMPTY_TOUR), WA_BROADCAST_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", WA_BROADCAST_TOUR), WA_BROADCAST_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [
      PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR, SMART_CAPTURE_TOUR, CONTACT_TOUR,
      WA_RECIPIENT_TOUR, WA_TEMPLATE_TOUR, WA_GROUP_TOUR,
    ].map((tour) => tour.key);
    expect(keys).not.toContain(WA_BROADCAST_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(WA_BROADCAST_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(WA_BROADCAST_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(WA_BROADCAST_TOUR, [
      "components/whatsapp-marketing/broadcasting-wa/BroadcastingWAClient.tsx",
      "components/whatsapp-marketing/broadcasting-wa/BroadcastingWATable.tsx",
    ]);
  });

  it.each(["id", "en"] as const)("names buttons, fields, statuses and menus as the app does (%s)", (language) => {
    const dictionary = DICTIONARIES[language];
    const { table, tour, waBroadcasts } = dictionary;
    const text = tour.waBroadcasts;
    const { form, statuses, metrics, statsShort, columns, stats, bulk, actions } = waBroadcasts;
    // "Duplikat ({count})" is "Duplikat" in a sentence.
    const word = (label: string) => label.replace(/ \(\{count\}\)$/, "");
    const nav = (name: string) => navLabel(dictionary, name);

    // What a broadcast needs first: an Approved template and the people to send it to.
    for (const label of [nav("Templates"), nav("Recipients"), nav("Groups"), "Approved"]) {
      expect(text.welcome.body).toContain(label);
    }

    for (const label of [
      waBroadcasts.create, form.name, form.template, form.audience, form.individual, form.groups, nav("Recipients"),
      form.send, form.saveDraft, "Approved",
      // The placeholder the variable field suggests, such as {{contact.name||Tamu}}.
      form.variablePlaceholder.match(/\{\{[^}]+\}\}/)![0],
    ]) {
      expect(text.create.body).toContain(label);
    }
    expect(text.create.bodyPhone).not.toContain(waBroadcasts.create);
    expect(text.create.bodyPhone).toContain(form.send);
    expect(text.create.preview).toContain(waBroadcasts.create);

    expect(text.filters.body).toContain(columns.status);
    expect(text.filters.preview).toContain(table.filters);

    expect(text.search.body).toContain(table.sort);
    expect(text.search.preview).toContain(table.sort);
    expect(text.search.bodyPhone).not.toContain("/");

    for (const label of [statuses.draft, statuses["in queue"], statuses.sent, statuses.failed, form.send, metrics.failed, "Approved"]) {
      expect(text.status.body).toContain(label);
    }

    // The letters in the Delivery Stats column, each with what it stands for.
    for (const id of ["sent", "delivered", "read", "failed"] as const) {
      expect(text.stats.body).toContain(`${statsShort[id]} ${metrics[id]}`);
    }
    expect(text.stats.body).toContain(columns.target);

    for (const label of [stats.title, ...Object.values(metrics), stats.reload, stats.recipientsTitle, stats.columns.error]) {
      expect(text.row.body).toContain(label);
    }

    for (const label of [bulk.duplicate, bulk.delete].map(word)) {
      expect(text.select.body).toContain(label);
    }
    expect(text.select.body).toContain(statuses.draft);
    for (const label of [actions.view, actions.duplicate, actions.edit, actions.delete, "(duplicate)", form.updateSend, statuses.draft]) {
      expect(text.actions.body).toContain(label);
    }
  });
});

describe("the Email Marketing Overview guide", () => {
  const PAGE = ["email-add-campaign", "email-stat-audience", "email-stat-sent", "email-stat-open-rate"];
  const stepsWith = (names: string[]) =>
    visibleSteps(EMAIL_OVERVIEW_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);

  it("has 7 steps with campaigns", () => {
    expect(stepsWith([...PAGE, "email-latest-head", "email-latest-row", "email-campaign-status"])).toEqual([
      "welcome", "add", "audience", "sent", "openRate", "latest", "status",
    ]);
  });

  it("shows where the campaigns will appear instead of the list while there are none", () => {
    expect(stepsWith([...PAGE, "email-latest-empty"])).toEqual(["welcome", "add", "audience", "sent", "openRate", "empty"]);
  });

  it("leaves the cards out when the figures failed to load", () => {
    expect(stepsWith(["email-add-campaign", "email-latest-empty"])).toEqual(["welcome", "add", "empty"]);
  });

  describe("after it was seen without campaigns", () => {
    const now = Date.parse("2026-12-23T08:00:00Z");
    const { key } = EMAIL_OVERVIEW_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are campaigns", () => {
      const seen = after("completed", EMAIL_OVERVIEW_EMPTY_TOUR);
      expect(shouldAutoShow(seen, EMAIL_OVERVIEW_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, EMAIL_OVERVIEW_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the list is empty again", () => {
      expect(shouldAutoShow(after("dismissed", EMAIL_OVERVIEW_EMPTY_TOUR), EMAIL_OVERVIEW_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", EMAIL_OVERVIEW_TOUR), EMAIL_OVERVIEW_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [
      PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR, SMART_CAPTURE_TOUR, CONTACT_TOUR,
      WA_RECIPIENT_TOUR, WA_TEMPLATE_TOUR, WA_GROUP_TOUR, WA_BROADCAST_TOUR,
    ].map((tour) => tour.key);
    expect(keys).not.toContain(EMAIL_OVERVIEW_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(EMAIL_OVERVIEW_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(EMAIL_OVERVIEW_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(EMAIL_OVERVIEW_TOUR, ["components/email-marketing/OverviewClient.tsx"]);
    // StatCard puts its `tour` on its card, and both cards of the audience step carry it.
    const code = readFileSync("components/email-marketing/OverviewClient.tsx", "utf8");
    expect(code).toContain("data-tour={tour}");
    expect(code.match(/tour="email-stat-audience"/g)).toHaveLength(2);
    // The empty list gets the empty step's anchor and the guide without campaigns; its title is the latest step's only with campaigns.
    expect(code).toContain('data-tour={recent.length === 0 ? "email-latest-empty" : undefined}');
    expect(code).toContain('data-tour={recent.length > 0 ? "email-latest-head" : undefined}');
    expect(code).toContain("recent.length === 0 ? EMAIL_OVERVIEW_EMPTY_TOUR : EMAIL_OVERVIEW_TOUR");
  });

  it.each(["id", "en"] as const)("names buttons, fields, cards and statuses as the app does (%s)", (language) => {
    const dictionary = DICTIONARIES[language];
    const { tour, emailOverview, emailComposer } = dictionary;
    const text = tour.emailOverview;
    const { stats } = emailOverview;
    const { picker, editor } = emailComposer;
    const nav = (name: string) => navLabel(dictionary, name);
    // "Total {count} kampanye" is "Total" in a sentence; "All time: {rate} of …" is "All time".
    const lead = (label: string) => label.split(/[:{]/)[0].trim();

    for (const label of [nav("Subscribers"), nav("Mailing Lists"), nav("Campaigns")]) {
      expect(text.welcome.body).toContain(label);
    }

    for (const label of [
      emailOverview.addCampaign, emailComposer.subject, emailComposer.content, editor.simple, editor.visualBuilder,
      emailComposer.sendFrom, emailComposer.defaultSender, emailComposer.recipients, picker.sourceMailingList,
      picker.sourceSubscriber, emailComposer.createAndSend, emailComposer.saveDraft,
    ]) {
      expect(text.add.body).toContain(label);
    }
    expect(text.add.preview).toContain(emailOverview.addCampaign);

    expect(text.audience.body).toContain(stats.subscribers);
    expect(text.audience.body).toContain(stats.mailingLists);
    expect(text.audience.body).toContain(nav("Subscribers"));

    for (const label of ["Sent", "Draft", "Failed", nav("Campaigns")]) {
      expect(text.sent.body).toContain(label);
    }
    expect(text.sent.body.toLowerCase()).toContain(lead(stats.totalCampaigns.other).toLowerCase());
    expect(text.sent.body).toContain("30");

    for (const label of [lead(stats.allTime), stats.noDelivery, "—", "30"]) {
      expect(text.openRate.body).toContain(label);
    }

    for (const label of [emailOverview.notSent, emailOverview.viewAll, nav("Campaigns")]) {
      expect(text.latest.body).toContain(label);
    }

    // The API's words, as the chips show them.
    for (const label of ["Draft", "In Queue", "Processing", "Sent", "Failed", "Stopped", emailComposer.createAndSend]) {
      expect(text.status.body).toContain(label);
    }

    expect(text.empty.body).toContain(emailOverview.viewAll);
    expect(text.empty.body).toContain(nav("Campaigns"));
  });
});

describe("the Subscribers guide", () => {
  // No filters on this page. Its buttons are in the page header, not in the table's toolbar.
  const PAGE = ["subscriber-add", "subscriber-import", "subscriber-history", "table-search", "table-sort", "table-view"];
  const stepsWith = (names: string[]) =>
    visibleSteps(EMAIL_SUBSCRIBER_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);

  it("has 10 steps with subscribers", () => {
    expect(stepsWith([...PAGE, "subscriber-more", "table-row", "row-select", "row-quick", "row-actions"])).toEqual([
      "welcome", "add", "import", "history", "more", "search", "row", "select", "actions", "view",
    ]);
  });

  it("shows where the subscribers will appear instead of the rows, and leaves Delete all out, while there are none", () => {
    expect(stepsWith([...PAGE, "table-empty"])).toEqual(["welcome", "add", "import", "history", "search", "empty", "view"]);
  });

  it("anchors the ⋮ menu only while there are subscribers, the same test that picks the guide", () => {
    const code = readFileSync("components/email-marketing/subscribers/SubscribersClient.tsx", "utf8");
    expect(code).toContain("const hasSubscribers = subscribers.length > 0;");
    expect(code).toContain('data-tour={hasSubscribers ? "subscriber-more" : undefined}');
    expect(code).toContain("usePageTour(hasSubscribers ? EMAIL_SUBSCRIBER_TOUR : EMAIL_SUBSCRIBER_EMPTY_TOUR");
  });

  it("points at the first row's bin icon and its ⋮, which come in that order", () => {
    const step = EMAIL_SUBSCRIBER_TOUR.steps.find((s) => s.id === "actions")!;
    expect(step.targets).toEqual(["row-quick", "row-actions"]);
    // `first: 2` takes the first two in the page's order: one pinned icon per row (SubscriberPreviews.test), then ⋮.
    expect(step.first).toBe(2);
    const cell = readFileSync("components/ui/super-table/components/RowActionsCell.tsx", "utf8");
    expect(cell.indexOf('data-tour="row-quick"')).toBeGreaterThan(-1);
    expect(cell.indexOf('data-tour="row-quick"')).toBeLessThan(cell.indexOf('data-tour="row-actions"'));
  });

  describe("after it was seen without subscribers", () => {
    const now = Date.parse("2026-12-23T08:00:00Z");
    const { key } = EMAIL_SUBSCRIBER_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are subscribers", () => {
      const seen = after("completed", EMAIL_SUBSCRIBER_EMPTY_TOUR);
      expect(shouldAutoShow(seen, EMAIL_SUBSCRIBER_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, EMAIL_SUBSCRIBER_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the list is empty again", () => {
      expect(shouldAutoShow(after("dismissed", EMAIL_SUBSCRIBER_EMPTY_TOUR), EMAIL_SUBSCRIBER_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", EMAIL_SUBSCRIBER_TOUR), EMAIL_SUBSCRIBER_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [
      PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR, SMART_CAPTURE_TOUR, CONTACT_TOUR,
      WA_RECIPIENT_TOUR, WA_TEMPLATE_TOUR, WA_GROUP_TOUR, WA_BROADCAST_TOUR, EMAIL_OVERVIEW_TOUR,
    ].map((tour) => tour.key);
    expect(keys).not.toContain(EMAIL_SUBSCRIBER_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(EMAIL_SUBSCRIBER_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(EMAIL_SUBSCRIBER_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(EMAIL_SUBSCRIBER_TOUR, [
      "components/email-marketing/subscribers/SubscribersClient.tsx",
      "components/email-marketing/subscribers/SubscribersTable.tsx",
    ]);
  });

  it.each(["id", "en"] as const)("names buttons, steps and menus as the page does (%s)", (language) => {
    const dictionary = DICTIONARIES[language];
    const { importHistory, importWizard, saveAs, table, tour, emailSubscribers } = dictionary;
    const text = tour.emailSubscribers;
    const { bulk, actions, form } = emailSubscribers;
    const nav = (name: string) => navLabel(dictionary, name);
    // "Duplikat ({count})" is "Duplikat" in a sentence.
    const word = (label: string) => label.replace(/ \(\{count\}\)$/, "");

    expect(text.welcome.body).toContain(nav("Contacts"));

    for (const label of [emailSubscribers.add, form.manual, form.fromContacts, form.email, form.name]) {
      expect(text.add.body).toContain(label);
    }
    expect(text.add.preview).toContain(emailSubscribers.add);

    for (const label of [...Object.values(importWizard.steps), importWizard.upload.template, form.name, form.email]) {
      expect(text.import.body).toContain(label);
    }
    expect(text.import.preview).toContain(emailSubscribers.import);

    expect(text.history.body).toContain(emailSubscribers.history);
    expect(text.history.preview).toContain(emailSubscribers.history);
    const { review, stop, rollback } = importHistory.actions;
    for (const label of [importHistory.statuses["Waiting for Review"], review, stop, rollback]) {
      expect(text.history.body).toContain(label);
    }

    expect(text.more.title).toBe(emailSubscribers.deleteAll);
    expect(text.more.body).toContain(emailSubscribers.deleteAll);
    expect(text.more.body).toContain(nav("Contacts"));
    expect(text.more.body).toContain(nav("Recipients"));

    expect(text.search.body).toContain(table.sort);
    expect(text.search.preview).toContain(table.sort);
    expect(text.search.bodyPhone).not.toContain("/");

    for (const label of [form.editTitle, form.emailLocked, form.mailingLists, form.addCustomField, nav("Contacts"), nav("Mailing Lists")]) {
      expect(text.row.body).toContain(label);
    }
    // The window's Mailing Lists part is named before Add Custom Field (the menu comes at the end).
    const listsAt = text.row.body.indexOf(form.mailingLists);
    expect(listsAt).toBeGreaterThan(-1);
    expect(listsAt).toBeLessThan(text.row.body.indexOf(form.addCustomField));

    for (const label of [bulk.saveAs, bulk.duplicate, bulk.delete].map(word)) {
      expect(text.select.body).toContain(label);
    }
    expect(text.select.body).toContain(saveAs.targets.recipient);
    expect(text.select.body).toContain(saveAs.targets.contact);

    for (const label of [actions.edit, actions.duplicate, actions.delete, "(duplicate)"]) {
      expect(text.actions.body).toContain(label);
    }
  });
});

describe("the Campaigns guide", () => {
  const TOOLBAR = ["campaign-add", "table-filters", "table-search", "table-sort", "table-view"];
  const ROWS = ["campaign-status", "campaign-numbers", "table-row", "row-select", "row-actions"];
  const stepsWith = (names: string[]) =>
    visibleSteps(EMAIL_CAMPAIGN_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);
  const PAGE_CODE = readFileSync("components/email-marketing/campaigns/CampaignsClient.tsx", "utf8");
  const TABLE_CODE = readFileSync("components/email-marketing/campaigns/CampaignsTable.tsx", "utf8");

  it("has 10 steps with campaigns", () => {
    expect(stepsWith([...TOOLBAR, ...ROWS])).toEqual([
      "welcome", "add", "filters", "search", "status", "numbers", "row", "select", "actions", "view",
    ]);
  });

  it("shows where the campaigns will appear instead of the rows while there are none", () => {
    expect(stepsWith([...TOOLBAR, "table-empty"])).toEqual(["welcome", "add", "filters", "search", "empty", "view"]);
  });

  it("is picked from the list the table shows, once it has loaded", () => {
    expect(PAGE_CODE).toContain("const hasLoaded = campaignsResponse !== undefined && !isLoading && !isError;");
    expect(PAGE_CODE).toContain("campaigns.length === 0 ? EMAIL_CAMPAIGN_EMPTY_TOUR : EMAIL_CAMPAIGN_TOUR");
  });

  it("marks only the first row's numbers, so a hidden column cannot pull in the second row", () => {
    expect(TABLE_CODE).toContain('data-tour={first ? "campaign-numbers" : undefined}');
    expect(TABLE_CODE.split("<Count first={row.index === 0}>").length - 1).toBe(EMAIL_CAMPAIGN_TABLE.numbers.length);
    const numbers = EMAIL_CAMPAIGN_TOUR.steps.find((step) => step.id === "numbers")!;
    expect(numbers.first).toBeUndefined();
  });

  describe("after it was seen without campaigns", () => {
    const now = Date.parse("2026-12-23T08:00:00Z");
    const { key } = EMAIL_CAMPAIGN_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are campaigns", () => {
      const seen = after("completed", EMAIL_CAMPAIGN_EMPTY_TOUR);
      expect(shouldAutoShow(seen, EMAIL_CAMPAIGN_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, EMAIL_CAMPAIGN_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the list is empty again", () => {
      expect(shouldAutoShow(after("dismissed", EMAIL_CAMPAIGN_EMPTY_TOUR), EMAIL_CAMPAIGN_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", EMAIL_CAMPAIGN_TOUR), EMAIL_CAMPAIGN_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [
      PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR, SMART_CAPTURE_TOUR, CONTACT_TOUR,
      WA_RECIPIENT_TOUR, WA_TEMPLATE_TOUR, WA_GROUP_TOUR, WA_BROADCAST_TOUR, EMAIL_OVERVIEW_TOUR, EMAIL_SUBSCRIBER_TOUR,
    ].map((tour) => tour.key);
    expect(keys).not.toContain(EMAIL_CAMPAIGN_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(EMAIL_CAMPAIGN_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(EMAIL_CAMPAIGN_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(EMAIL_CAMPAIGN_TOUR, [
      "components/email-marketing/campaigns/CampaignsClient.tsx",
      "components/email-marketing/campaigns/CampaignsTable.tsx",
    ]);
  });

  it.each(["id", "en"] as const)("names buttons, fields, cards, statuses and menus as the app does (%s)", (language) => {
    const dictionary = DICTIONARIES[language];
    const { table, tour, emailCampaigns, emailComposer } = dictionary;
    const text = tour.emailCampaigns;
    const { columns, bulk, actions, stats } = emailCampaigns;
    const { picker, editor } = emailComposer;
    const nav = (name: string) => navLabel(dictionary, name);
    // "Duplikat ({count})" is "Duplikat" in a sentence.
    const word = (label: string) => label.replace(/ \(\{count\}\)$/, "");

    for (const label of [nav("Subscribers"), nav("Mailing Lists")]) {
      expect(text.welcome.body).toContain(label);
    }

    for (const label of [
      emailCampaigns.add, emailComposer.subject, emailComposer.content, editor.simple, editor.visualBuilder,
      emailComposer.sendFrom, emailComposer.defaultSender, emailComposer.recipients, picker.sourceMailingList,
      picker.sourceSubscriber, emailComposer.createAndSend, emailComposer.saveDraft,
    ]) {
      expect(text.add.body).toContain(label);
    }
    expect(text.add.preview).toContain(emailCampaigns.add);

    expect(text.filters.body).toContain(emailCampaigns.statusFilter);
    expect(text.filters.preview).toContain(table.filters);

    expect(text.search.body).toContain(table.sort);
    expect(text.search.body).toContain(columns.openRate);
    expect(text.search.preview).toContain(table.sort);
    expect(text.search.bodyPhone).not.toContain("/");

    // The API's words, as the chips show them.
    for (const label of [...CAMPAIGN_STATUS_OPTIONS, emailComposer.createAndSend]) {
      expect(text.status.body).toContain(label);
    }

    for (const id of EMAIL_CAMPAIGN_TABLE.numbers) {
      expect(text.numbers.body).toContain(columns[id]);
    }
    expect(text.numbers.body).toContain("—");

    for (const label of [
      stats.status, stats.sentDate, stats.totalTarget, stats.cards.delivered, stats.cards.opened, stats.cards.clicked,
      stats.cards.bounced, stats.preview,
      stats.subscribersStatus, stats.columns.errorMessage, "Draft",
    ]) {
      expect(text.row.body).toContain(label);
    }

    for (const label of [word(bulk.duplicate), word(bulk.delete), "In Queue", "Processing"]) {
      expect(text.select.body).toContain(label);
    }

    for (const label of [
      actions.stop, actions.resend, actions.edit, actions.duplicate, actions.delete, "(duplicate)",
      "In Queue", "Processing", "Failed", "Draft",
    ]) {
      expect(text.actions.body).toContain(label);
    }
    for (const label of ["In Queue", "Failed"]) {
      expect(text.actions.preview).toContain(label);
    }
  });
});

describe("the Mailing Lists guide", () => {
  const TOOLBAR = ["mailing-list-add", "table-search", "table-sort", "table-view"];
  const ROWS = ["mailing-list-count", "table-row", "row-actions"];
  const stepsWith = (names: string[]) =>
    visibleSteps(EMAIL_MAILING_LIST_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map(
      (step) => step.id,
    );
  const PAGE_CODE = readFileSync("components/email-marketing/mailing-lists/MailingListsClient.tsx", "utf8");

  it("has 7 steps with mailing lists", () => {
    expect(stepsWith([...TOOLBAR, ...ROWS])).toEqual(["welcome", "add", "search", "count", "row", "actions", "view"]);
  });

  it("shows where the mailing lists will appear instead of the rows while there are none", () => {
    expect(stepsWith([...TOOLBAR, "table-empty"])).toEqual(["welcome", "add", "search", "empty", "view"]);
  });

  it("is picked from the list the table shows, once it has loaded", () => {
    expect(PAGE_CODE).toContain("const hasLoaded = data !== undefined && !isLoading && !isError;");
    expect(PAGE_CODE).toContain("lists.length === 0 ? EMAIL_MAILING_LIST_EMPTY_TOUR : EMAIL_MAILING_LIST_TOUR");
  });

  it("highlights only the first row for what every row has", () => {
    const rowSteps = EMAIL_MAILING_LIST_TOUR.steps.filter((step) => (step.targets ?? []).some((name) => ROWS.includes(name)));
    expect(rowSteps.map((step) => [step.id, step.first])).toEqual([["count", 1], ["row", 1], ["actions", 1]]);
  });

  describe("after it was seen without mailing lists", () => {
    const now = Date.parse("2026-12-23T08:00:00Z");
    const { key } = EMAIL_MAILING_LIST_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are mailing lists", () => {
      const seen = after("completed", EMAIL_MAILING_LIST_EMPTY_TOUR);
      expect(shouldAutoShow(seen, EMAIL_MAILING_LIST_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, EMAIL_MAILING_LIST_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the list is empty again", () => {
      expect(shouldAutoShow(after("dismissed", EMAIL_MAILING_LIST_EMPTY_TOUR), EMAIL_MAILING_LIST_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", EMAIL_MAILING_LIST_TOUR), EMAIL_MAILING_LIST_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [
      PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR, SMART_CAPTURE_TOUR, CONTACT_TOUR,
      WA_RECIPIENT_TOUR, WA_TEMPLATE_TOUR, WA_GROUP_TOUR, WA_BROADCAST_TOUR, EMAIL_OVERVIEW_TOUR, EMAIL_SUBSCRIBER_TOUR,
      EMAIL_CAMPAIGN_TOUR,
    ].map((tour) => tour.key);
    expect(keys).not.toContain(EMAIL_MAILING_LIST_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(EMAIL_MAILING_LIST_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(EMAIL_MAILING_LIST_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(EMAIL_MAILING_LIST_TOUR, [
      "components/email-marketing/mailing-lists/MailingListsClient.tsx",
      "components/email-marketing/mailing-lists/MailingListsTable.tsx",
    ]);
  });

  it.each(["id", "en"] as const)("names buttons, fields, tabs and menus as the app does (%s)", (language) => {
    const dictionary = DICTIONARIES[language];
    const { table, tour, emailLists, emailComposer, emailSubscribers } = dictionary;
    const text = tour.emailMailingLists;
    const { addForm, actions, detail } = emailLists;
    const nav = (name: string) => navLabel(dictionary, name);
    // "Keluarkan ({count})" is "Keluarkan" in a sentence.
    const word = (label: string) => label.replace(/ \(\{count\}\)$/, "");

    // Where a list is used: the recipients of a new campaign.
    for (const label of [nav("Campaigns"), emailComposer.recipients, emailComposer.picker.sourceMailingList]) {
      expect(text.welcome.body).toContain(label);
    }

    for (const label of [emailLists.add, addForm.name, addForm.create]) {
      expect(text.add.body).toContain(label);
    }
    expect(text.add.preview).toContain(emailLists.add);

    expect(text.search.body).toContain(table.sort);
    expect(text.search.preview).toContain(table.sort);
    expect(text.search.bodyPhone).not.toContain("/");

    // The number counts only who is still a subscriber (Contact.is_subscriber in the API).
    expect(text.count.body).toContain(nav("Subscribers"));

    for (const label of [
      detail.tabs.subscribers, detail.addSubscriber, emailSubscribers.form.manual, emailSubscribers.form.fromContacts,
      detail.import, detail.history, word(detail.bulk.remove), detail.bulk.removeAll, detail.tabs.campaigns,
      // Taken out of the list, they stay subscribers.
      nav("Subscribers"),
    ]) {
      expect(text.row.body).toContain(label);
    }

    for (const label of [actions.edit, actions.delete, nav("Subscribers"), nav("Campaigns")]) {
      expect(text.actions.body).toContain(label);
    }
  });
});

describe("the Omnichannel guide", () => {
  const LIST = ["omni-search", "omni-channels", "omni-period", "omni-new-contact"];
  const stepsWith = (names: string[]) =>
    visibleSteps(OMNICHANNEL_TOUR.steps, (step) =>
      [...step.targets!, ...(step.fallbackTargets ?? [])].some((name) => names.includes(name)),
    ).map((step) => step.id);
  const dir = "components/omnichannel/";
  const PAGE_CODE = readFileSync(`${dir}OmnichannelClient.tsx`, "utf8");
  const LIST_CODE = readFileSync(`${dir}ContactListSidebar.tsx`, "utf8");
  const AFTER_A_CLICK = ["start", "reply", "details"];

  it("has 9 steps with contacts, 8 for who may not fetch emails", () => {
    const page = [...LIST, "omni-contact", "omni-chat"];
    expect(stepsWith([...page, "omni-sync"])).toEqual([
      "welcome", "search", "filters", "newContact", "sync", "row", ...AFTER_A_CLICK,
    ]);
    expect(stepsWith(page)).toEqual(["welcome", "search", "filters", "newContact", "row", ...AFTER_A_CLICK]);
  });

  it("shows where the contacts will appear while there are none", () => {
    // New Contact shows only next to contacts: the empty list has its own Add Contact.
    expect(stepsWith(["omni-search", "omni-channels", "omni-period", "omni-sync", "omni-empty", "omni-chat"])).toEqual([
      "welcome", "search", "filters", "sync", "empty", ...AFTER_A_CLICK,
    ]);
  });

  it("points at the first contact for what a contact opens on a phone, which hides the chat area", () => {
    expect(stepsWith([...LIST, "omni-contact"])).toEqual(["welcome", "search", "filters", "newContact", "row", ...AFTER_A_CLICK]);
    // Nobody to point at without contacts: those steps wait for the full guide.
    expect(stepsWith(["omni-search", "omni-channels", "omni-period", "omni-empty"])).toEqual([
      "welcome", "search", "filters", "empty",
    ]);
    for (const step of OMNICHANNEL_TOUR.steps.filter((s) => AFTER_A_CLICK.includes(s.id))) {
      expect([step.targets, step.fallbackTargets, step.first]).toEqual([["omni-chat"], ["omni-contact"], 1]);
    }
  });

  it("highlights only the first contact", () => {
    expect(OMNICHANNEL_TOUR.steps.find((step) => step.id === "row")!.first).toBe(1);
  });

  it("is picked once the list has loaded, the empty one only when there is no contact at all", () => {
    expect(PAGE_CODE).toContain(
      "const hasLoaded = omnichannelContactsData !== undefined && !isLoadingContacts && !isContactsError;",
    );
    expect(PAGE_CODE).toContain(
      'filteredContacts.length === 0 && !searchTerm && listChannelFilter === "all" && listTimeFilter === 0;',
    );
    expect(PAGE_CODE).toContain("hasNoContacts ? OMNICHANNEL_EMPTY_TOUR : OMNICHANNEL_TOUR");
    // The same rule for the place where the contacts will appear (contactListEmptyState.test.ts).
    expect(LIST_CODE).toContain('data-tour={emptyState === "none" ? "omni-empty" : undefined}');
  });

  it("does not open by itself over a chat, and closes an open chat when started from its button", () => {
    // A link to a conversation (a notification) opens that chat.
    expect(PAGE_CODE).toContain("ready: hasLoaded && !selectedContact && !conversationParam,");
    expect(PAGE_CODE).toMatch(/prepare: \(\) => \{\s+if \(!selectedContact\) return false;\s+handleBack\(\);\s+return true;/);
  });

  it("tells a phone what the app does there: the contact's details open over the chat, with a cross", () => {
    const sidebar = readFileSync(`${dir}ConversationDetailSidebar.tsx`, "utf8");
    expect(PAGE_CODE).toContain("const [isSidebarOpen, setIsSidebarOpen] = useState(true);");
    expect(sidebar).toContain("absolute right-0 top-0 bottom-0 z-20 xl:relative");
    expect(sidebar).toMatch(/className="xl:hidden[^"]*" onClick=\{onClose\}>\s+<X /);
    expect(DICTIONARIES.id.tour.omnichannel.row.bodyPhone).toContain("menutupi chat: tutup dengan tanda silang");
    expect(DICTIONARIES.en.tour.omnichannel.row.bodyPhone).toContain("covering it: close them with the cross");
  });

  it("explains the email buttons only to who may use them", () => {
    // permissions_require("omnichannel:setup") on POST /omnichannels/emails/refresh in the API.
    expect(LIST_CODE).toContain('const canSyncEmails = usePermission().can("omnichannel:setup");');
    expect(LIST_CODE).toContain('data-tour={canSyncEmails ? "omni-sync" : undefined}');
  });

  describe("after it was seen without contacts", () => {
    const now = Date.parse("2026-12-28T08:00:00Z");
    const { key } = OMNICHANNEL_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are contacts", () => {
      const seen = after("completed", OMNICHANNEL_EMPTY_TOUR);
      expect(shouldAutoShow(seen, OMNICHANNEL_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, OMNICHANNEL_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the list is empty again", () => {
      expect(shouldAutoShow(after("dismissed", OMNICHANNEL_EMPTY_TOUR), OMNICHANNEL_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", OMNICHANNEL_TOUR), OMNICHANNEL_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [
      PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR, SMART_CAPTURE_TOUR, CONTACT_TOUR,
      WA_RECIPIENT_TOUR, WA_TEMPLATE_TOUR, WA_GROUP_TOUR, WA_BROADCAST_TOUR, EMAIL_OVERVIEW_TOUR, EMAIL_SUBSCRIBER_TOUR,
      EMAIL_CAMPAIGN_TOUR, EMAIL_MAILING_LIST_TOUR,
    ].map((tour) => tour.key);
    expect(keys).not.toContain(OMNICHANNEL_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(OMNICHANNEL_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(OMNICHANNEL_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(OMNICHANNEL_TOUR, [
      `${dir}OmnichannelClient.tsx`,
      `${dir}ContactListSidebar.tsx`,
      `${dir}ConversationPanel.tsx`,
    ]);
  });

  it.each(["id", "en"] as const)("names buttons, fields, tabs and menus as the app does (%s)", (language) => {
    const dictionary = DICTIONARIES[language];
    const { tour, omnichannel, contacts, workspace, copilot } = dictionary;
    const text = tour.omnichannel;
    const { list, panel, email, details } = omnichannel;
    const nav = (name: string) => navLabel(dictionary, name);
    const channels = [list.channels.whatsapp, list.channels.sms, list.channels.email];

    // Website chats are not in this inbox (the API leaves web_widget out): they are in the Workspace.
    for (const label of [...channels, `${nav("Support")} › ${nav("Workspace")}`]) expect(text.welcome.body).toContain(label);

    for (const label of [...channels, list.periods.day, list.periods.week, list.periods.month, list.channels.all, list.periods.all]) {
      expect(text.filters.body).toContain(label);
    }

    for (const label of [list.newContact, contacts.columns.name, list.create, contacts.duplicate.merge, nav("Contacts")]) {
      expect(text.newContact.body).toContain(label);
    }
    expect(text.newContact.preview).toContain(list.newContact);

    for (const label of [list.refresh, list.fullSync]) expect(text.sync.body).toContain(label);

    // FREQUENT_CONTACT_WINDOW_DAYS = 30 in the API (omnichannel_service.py).
    for (const label of [list.noConversations, "30"]) {
      expect(text.row.body).toContain(label);
      expect(text.row.bodyPhone).toContain(label);
    }

    for (const label of [list.addContact, nav("Contacts")]) expect(text.empty.body).toContain(label);

    for (const label of [panel.start.whatsapp.title, ...channels]) expect(text.start.body).toContain(label);
    if (language === "en") expect(text.start.body).toContain(panel.start.email.title);
    // A new SMS cannot be started (API): the guide does not offer it.
    expect(text.start.body).not.toContain(panel.start.sms.title);

    for (const body of [text.reply.body, text.reply.bodyPhone!]) {
      for (const label of [email.reply, email.send, copilot.title]) expect(body).toContain(label);
      // The API sends no CC or BCC yet: the form has neither.
      for (const label of ["CC", "BCC"]) expect(body).not.toContain(label);
      // SUBJEK is written in capitals by the form only.
      expect(body.toLowerCase()).toContain(email.subject.toLowerCase());
    }
    expect(text.reply.preview).toContain(email.reply);
    expect(text.reply.bodyPhone).not.toContain("Enter");

    for (const label of [
      details.assignedTo, workspace.context.status, workspace.context.priority, workspace.context.tags, details.notes,
      workspace.statusActions.solved, workspace.statusActions.closed,
    ]) {
      expect(text.details.body).toContain(label);
    }
  });
});

describe("the Companies guide", () => {
  // On the Discover tab; the two other tabs are named from their own tab.
  const PAGE = ["company-filters", "company-save-list", "table-search", "table-view", "company-tab-saved", "company-tab-lists"];
  const ROWS = ["table-row", "company-confidence"];
  const MANAGE = ["company-import", "row-select", "row-actions"];
  const stepsWith = (names: string[]) =>
    visibleSteps(COMPANY_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);
  const dir = "components/data-intelligence/";
  const PAGE_CODE = readFileSync(`${dir}companies/CompaniesWorkspaceClient.tsx`, "utf8").replace(/\r\n/g, "\n");
  const DISCOVER = PAGE_CODE.slice(PAGE_CODE.indexOf('{activeTab === "discover" && ('), PAGE_CODE.indexOf('{activeTab === "saved" && ('));

  it("has 12 steps with companies for who may change company data, 9 for the others", () => {
    expect(stepsWith([...PAGE, ...ROWS, ...MANAGE])).toEqual([
      "welcome", "filters", "import", "saveList", "search", "row", "confidence", "select", "actions", "view", "saved", "lists",
    ]);
    expect(stepsWith([...PAGE, ...ROWS])).toEqual([
      "welcome", "filters", "saveList", "search", "row", "confidence", "view", "saved", "lists",
    ]);
  });

  it("shows where the companies will appear while none matches", () => {
    expect(stepsWith([...PAGE, "company-import", "table-empty"])).toEqual([
      "welcome", "filters", "import", "saveList", "search", "empty", "view", "saved", "lists",
    ]);
  });

  it("explains import, ticking and the ⋮ menu only to who may change company data", () => {
    // permissions_require("companies") on import and on saving to the CRM in the API.
    expect(PAGE_CODE).toContain('const canManage = can("companies");');
    expect(DISCOVER).toMatch(/\{canManage && \(\s+<AppButton\s+data-tour="company-import"/);
    expect(DISCOVER).toContain('rowSelection={canManage ? "multi" : "none"}');
    expect(DISCOVER).toMatch(/rowActions=\{\s+canManage\s+\?/);
  });

  it("highlights only the first row for what every row has, and two boxes to tick", () => {
    const rowSteps = COMPANY_TOUR.steps.filter((step) => (step.targets ?? []).some((name) => [...ROWS, ...MANAGE].includes(name)));
    expect(rowSteps.filter((step) => step.id !== "import").map((step) => [step.id, step.first])).toEqual([
      ["row", 1], ["confidence", 1], ["select", 2], ["actions", 1],
    ]);
  });

  it("is picked from the companies of the last answered search, on the Discover tab", () => {
    expect(PAGE_CODE).toContain("discoverCompanies.length === 0 ? COMPANY_EMPTY_TOUR : COMPANY_TOUR");
    expect(PAGE_CODE).toContain('ready: activeTab === "discover" && discoverLoaded,');
    // Each search starts unloaded and is loaded only once it has answered.
    const fetch = PAGE_CODE.slice(PAGE_CODE.indexOf("const fetchDiscover"), PAGE_CODE.indexOf("useEffect(", PAGE_CODE.indexOf("const fetchDiscover")));
    expect(fetch).toMatch(
      /setDiscoverLoaded\(false\);[^]*await searchCompanyIntelligence[^]*setDiscoverCompanies\(response\.results\);[^]*setDiscoverLoaded\(true\);[^]*\} catch/,
    );
    expect(PAGE_CODE).toContain('disabled={activeTab === "discover" && !discoverLoaded}');
  });

  it("from another tab, goes to Discover and opens once its companies have loaded; a tab picked meanwhile calls it off", () => {
    expect(PAGE_CODE).toMatch(
      /const openGuide = \(\) => \{\s+if \(activeTab === "discover"\) \{\s+tour\.start\(\);\s+return;\s+\}\s+setDiscoverLoaded\(false\);\s+setActiveTabState\("discover"\);\s+setGuideAfterLoad\(true\);/,
    );
    expect(PAGE_CODE).toContain('if (!guideAfterLoad || activeTab !== "discover" || !discoverLoaded) return;');
    expect(PAGE_CODE).toMatch(/const setActiveTab = \(tab: WorkspaceTab\) => \{\s+setGuideAfterLoad\(false\);/);
    expect(PAGE_CODE).toContain("onChange={(_, val) => setActiveTab(val)}");
  });

  describe("after it was seen without companies", () => {
    const now = Date.parse("2026-12-30T08:00:00Z");
    const { key } = COMPANY_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are companies", () => {
      const seen = after("completed", COMPANY_EMPTY_TOUR);
      expect(shouldAutoShow(seen, COMPANY_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, COMPANY_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the list is empty again", () => {
      expect(shouldAutoShow(after("dismissed", COMPANY_EMPTY_TOUR), COMPANY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", COMPANY_TOUR), COMPANY_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [
      PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR, SMART_CAPTURE_TOUR, CONTACT_TOUR,
      WA_RECIPIENT_TOUR, WA_TEMPLATE_TOUR, WA_GROUP_TOUR, WA_BROADCAST_TOUR, EMAIL_OVERVIEW_TOUR, EMAIL_SUBSCRIBER_TOUR,
      EMAIL_CAMPAIGN_TOUR, EMAIL_MAILING_LIST_TOUR, OMNICHANNEL_TOUR,
    ].map((tour) => tour.key);
    expect(keys).not.toContain(COMPANY_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(COMPANY_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(COMPANY_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(COMPANY_TOUR, [`${dir}companies/CompaniesWorkspaceClient.tsx`, `${dir}company-table/CompanyTable.tsx`]);
  });

  it.each(["id", "en"] as const)("names buttons, fields, tabs and menus as the app does (%s)", (language) => {
    const dictionary = DICTIONARIES[language];
    const { tour, table, companies, companyDetail, dataIntelligence, importWizard } = dictionary;
    const text = tour.companies;
    const { tabs, discover, listForm, lists, saved } = companies;
    const { filters, confidence } = dataIntelligence;
    const nav = (name: string) => navLabel(dictionary, name);
    // "Simpan yang Dipilih ({count})" and "Jumlah Karyawan ({min} - {max})" are the words before the brackets in a sentence.
    const word = (label: string) => label.replace(/ \([^)]*\)$/, "");

    for (const label of [tabs.discover, tabs.saved, tabs.lists]) expect(text.welcome.body).toContain(label);

    for (const label of [
      filters.industry, filters.location, filters.regency, word(filters.employees), word(filters.financialStatus),
      filters.reachability, filters.minConfidence, filters.chips.clearAll,
      // New companies come from outside (Google Maps among them) only when the filters change.
      "Google Maps",
    ]) {
      expect(text.filters.body).toContain(label);
    }

    for (const label of [
      discover.import, companies.import.template, companies.import.fields.name, importWizard.steps.upload,
      importWizard.steps.mapping, importWizard.steps.preview, companies.import.results, tabs.discover, tabs.saved,
    ]) {
      expect(text.import.body).toContain(label);
    }
    expect(text.import.preview).toContain(discover.import);

    for (const label of [discover.saveAsList, listForm.name, listForm.submit, listForm.dynamic, tabs.discover, tabs.lists]) {
      expect(text.saveList.body).toContain(label);
    }
    expect(text.saveList.preview).toContain(discover.saveAsList);

    // Discover sorts through the API, which then (as for a search) looks only at the stored companies.
    for (const body of [text.search.body, text.search.bodyPhone!]) {
      expect(body).toContain(table.sort);
      expect(body).toContain("SmartSales");
    }
    expect(text.search.preview).toContain(table.sort);
    expect(text.search.bodyPhone).not.toContain("/");

    for (const label of [
      companyDetail.stats.industry, companyDetail.stats.employees, companyDetail.stats.revenue,
      companyDetail.stats.financialStatus, companyDetail.tabs["people-org"], companyDetail.tabs.signals,
      companyDetail.tabs.sources, companyDetail.lookup.button, discover.save,
    ]) {
      expect(text.row.body).toContain(label);
    }

    // The tiers of the API (explain.py), with where each one's data comes from.
    for (const label of [...Object.values(confidence), "Google Maps"]) expect(text.confidence.body).toContain(label);
    expect(text.confidence.title).toContain(companies.table.confidence);

    for (const label of [word(discover.saveSelected), tabs.saved]) expect(text.select.body).toContain(label);

    for (const label of [discover.save, tabs.saved, nav("Compliance")]) expect(text.actions.body).toContain(label);

    // Discover's export takes only the page that is loaded: the guide does not send anyone there.
    expect(text.view.body).not.toContain(word(table.exportData));

    for (const label of [
      filters.industry, filters.location, filters.source, saved.print, table.exportData, saved.addToList, saved.delete,
    ]) {
      expect(text.saved.body).toContain(label);
    }
    expect(text.saved.title).toContain(tabs.saved);

    for (const label of [
      lists.create, listForm.static, listForm.dynamic, lists.addCompanies, saved.addToList, tabs.saved, tabs.discover,
      lists.mine, lists.remove,
    ]) {
      expect(text.lists.body).toContain(label);
    }
    expect(text.lists.title).toContain(tabs.lists);
  });
});

describe("the Home dashboard guide", () => {
  const PAGE = [
    "dashboard-date-range", "dashboard-quick-filter", "dashboard-stat-sales", "dashboard-stat-deals",
    "dashboard-stat-average", "dashboard-funnel", "dashboard-products", "dashboard-product-detail",
  ];
  const EXPORT = ["dashboard-export-format", "dashboard-export"];
  const stepsWith = (names: string[]) =>
    visibleSteps(DASHBOARD_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);
  const PAGE_CODE = readFileSync("components/dashboard/DashboardClient.tsx", "utf8").replace(/\r\n/g, "\n");

  it("has 10 steps for who may export, 9 for the others", () => {
    expect(stepsWith([...PAGE, ...EXPORT, "dashboard-top-deals"])).toEqual([
      "welcome", "period", "export", "sales", "deals", "average", "funnel", "products", "productDetail", "topDeals",
    ]);
    expect(stepsWith([...PAGE, "dashboard-top-deals"])).toEqual([
      "welcome", "period", "sales", "deals", "average", "funnel", "products", "productDetail", "topDeals",
    ]);
  });

  it("shows an example of the Top Deal table while the period has no Won deal", () => {
    expect(stepsWith([...PAGE, ...EXPORT, "dashboard-top-deals-empty"])).toEqual([
      "welcome", "period", "export", "sales", "deals", "average", "funnel", "products", "productDetail", "topDealsEmpty",
    ]);
  });

  it("explains Export only to who may download it", () => {
    // The API answers 403 to Export without the "analytics" permission.
    expect(PAGE_CODE).toContain('const canExport = can("analytics");');
    expect(PAGE_CODE).toMatch(/\{canExport && \(\s+<Box sx=\{\{ flex: 1 \}\} data-tour="dashboard-export-format">/);
    expect(PAGE_CODE).toMatch(/\{canExport && \(\s+<Button\s+data-tour="dashboard-export"/);
  });

  it("is picked from the Top Deal list, and opens only once every part has loaded without an error", () => {
    expect(PAGE_CODE).toContain("const hasLoaded = !loading && !funnelLoading && !productsLoading && error === null;");
    expect(PAGE_CODE).toContain("topDeals.length === 0 ? DASHBOARD_EMPTY_TOUR : DASHBOARD_TOUR, { ready: hasLoaded }");
    expect(PAGE_CODE).toContain('data-tour={topDeals.length > 0 ? "dashboard-top-deals" : "dashboard-top-deals-empty"}');
    expect(PAGE_CODE).toContain("<TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />");
    expect(PAGE_CODE).toContain("<PageTour tour={tour} text={t.tour.dashboard} previews={DASHBOARD_PREVIEWS} />");
  });

  it("names the cards in the order the page shows them", () => {
    const cards = PAGE_CODE.slice(PAGE_CODE.indexOf("const statCards"), PAGE_CODE.indexOf("// \u2500\u2500\u2500 Page guide"));
    expect(Array.from(cards.matchAll(/\btitle: t\.dashboard\.(\w+),/g), (m) => m[1])).toEqual([
      "totalSalesValue", "topDealsValue", "averageDealSize",
    ]);
    expect(PAGE_CODE).toContain(
      'data-tour={i === 0 ? "dashboard-stat-sales" : i === 1 ? "dashboard-stat-deals" : "dashboard-stat-average"}',
    );
  });

  it("has no step for the funnel's Weekly / Monthly switch", () => {
    expect(PAGE_CODE).not.toMatch(/<Tabs\s+data-tour="dashboard-funnel/);
    for (const language of ["id", "en"] as const) {
      const { tour, dashboard } = DICTIONARIES[language];
      const texts = JSON.stringify(tour.dashboard);
      expect(texts).not.toContain(dashboard.weekly);
      expect(texts).not.toContain(dashboard.monthly);
    }
  });

  describe("after it was seen without Won deals", () => {
    const now = Date.parse("2026-12-30T08:00:00Z");
    const { key } = DASHBOARD_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are Won deals", () => {
      const seen = after("completed", DASHBOARD_EMPTY_TOUR);
      expect(shouldAutoShow(seen, DASHBOARD_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, DASHBOARD_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when a period is empty again", () => {
      expect(shouldAutoShow(after("dismissed", DASHBOARD_EMPTY_TOUR), DASHBOARD_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", DASHBOARD_TOUR), DASHBOARD_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [
      PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR, SMART_CAPTURE_TOUR, CONTACT_TOUR,
      WA_RECIPIENT_TOUR, WA_TEMPLATE_TOUR, WA_GROUP_TOUR, WA_BROADCAST_TOUR, EMAIL_OVERVIEW_TOUR, EMAIL_SUBSCRIBER_TOUR,
      EMAIL_CAMPAIGN_TOUR, EMAIL_MAILING_LIST_TOUR, OMNICHANNEL_TOUR, COMPANY_TOUR,
    ].map((tour) => tour.key);
    expect(keys).not.toContain(DASHBOARD_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(DASHBOARD_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(DASHBOARD_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(DASHBOARD_TOUR, ["components/dashboard/DashboardClient.tsx"]);
  });

  it.each(["id", "en"] as const)("names buttons, boxes, cards and columns as the app does (%s)", (language) => {
    const { tour, dashboard } = DICTIONARIES[language];
    const text = tour.dashboard;
    const { columns, detailModal, productRanges } = dashboard;

    expect(text.welcome.title).toContain(dashboard.title);

    for (const label of [
      dashboard.last30Days, dashboard.thisMonth, dashboard.selectDateRange, dashboard.salesFunnel, dashboard.topDeal,
      dashboard.productPerformance,
    ]) {
      expect(text.period.body).toContain(label);
    }

    for (const label of ["CSV", "Excel", dashboard.selectFormat, dashboard.export]) expect(text.export.body).toContain(label);

    expect(text.sales.title).toBe(dashboard.totalSalesValue);
    expect(text.deals.title).toBe(dashboard.topDealsValue);
    expect(text.average.title).toBe(dashboard.averageDealSize);
    expect(text.funnel.title).toBe(dashboard.salesFunnel);
    expect(text.products.title).toBe(dashboard.productPerformance);
    expect(text.topDeals.title).toBe(dashboard.topDeal);

    // The API counts at most 50 Won deals for this card (top_deals_limit, le=50).
    expect(text.deals.body).toContain(formatText(dashboard.dealsCount, { count: 50 }));
    expect(text.average.body).toContain(dashboard.totalSalesValue);

    for (const body of [text.funnel.body, text.funnel.bodyPhone!]) expect(body).toContain(dashboard.noFunnelData);

    for (const body of [text.products.body, text.products.bodyPhone!]) {
      expect(body).toContain(productRanges.this_month);
      expect(body).toContain(productRanges.custom);
    }

    for (const label of [dashboard.detail, detailModal.product, detailModal.unitsSold, detailModal.wonDeals]) {
      expect(text.productDetail.body).toContain(label);
    }
    expect(text.productDetail.preview).toContain(dashboard.detail);

    for (const body of [text.topDeals.body, text.topDealsEmpty.body]) {
      for (const label of Object.values(columns)) expect(body).toContain(label);
    }
  });
});

describe("the Analytics dashboard guide", () => {
  const PAGE = [
    "analytics-date-range", "analytics-quick-filter", "analytics-export-format", "analytics-export",
    "analytics-stat-sales", "analytics-stat-conversion", "analytics-stat-top", "analytics-stat-average",
    "analytics-team", "analytics-ranking", "analytics-activity",
  ];
  const stepsWith = (names: string[]) =>
    visibleSteps(ANALYTICS_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);
  const PAGE_CODE = readFileSync("components/analytics/AnalyticsDashboardClient.tsx", "utf8").replace(/\r\n/g, "\n");

  it("has 11 steps", () => {
    expect(stepsWith([...PAGE, "analytics-trend"])).toEqual([
      "welcome", "period", "export", "sales", "conversion", "topPerformer", "average", "trend", "team", "ranking", "activity",
    ]);
  });

  it("shows an example of the Sales Trend while the period has no Won deal", () => {
    expect(stepsWith([...PAGE, "analytics-trend-empty"])).toEqual([
      "welcome", "period", "export", "sales", "conversion", "topPerformer", "average", "trendEmpty", "team", "ranking", "activity",
    ]);
  });

  it("explains Export to everyone who has the page: the page itself needs the analytics permission", () => {
    const nav = readFileSync("lib/config/sidebarNav.ts", "utf8").replace(/\r\n/g, "\n");
    expect(nav).toMatch(/path: "\/analytics\/dashboard",\n\s+permission: "analytics",/);
    expect(PAGE_CODE).not.toContain("canExport");
  });

  it("is picked from the Sales Trend, and opens only once every part has loaded, none failed", () => {
    expect(PAGE_CODE).toContain("const hasTrend = trendItems.length > 0 && seriesKeys.length > 0;");
    expect(PAGE_CODE).toContain(
      "!summaryLoading && !trendLoading && !teamLoading && !rankingLoading && !activityLoading && !anyFailed && summary !== undefined;",
    );
    expect(PAGE_CODE).toContain("usePageTour(hasTrend ? ANALYTICS_TOUR : ANALYTICS_EMPTY_TOUR, { ready: hasLoaded })");
    expect(PAGE_CODE).toContain('data-tour={hasTrend ? "analytics-trend" : "analytics-trend-empty"}');
    // The empty text shows exactly when hasTrend is false.
    expect(PAGE_CODE).toContain("trendItems.length === 0 || seriesKeys.length === 0 ? (");
    expect(PAGE_CODE).toContain("<TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />");
    expect(PAGE_CODE).toContain("<PageTour tour={tour} text={t.tour.analytics} previews={ANALYTICS_PREVIEWS} />");
  });

  it("names the cards in the order the page shows them", () => {
    const cards = PAGE_CODE.slice(PAGE_CODE.indexOf("const analyticsCardData"), PAGE_CODE.indexOf("}, [summary, text, shared]);"));
    expect(Array.from(cards.matchAll(/\btitle: (\w+\.\w+),/g), (m) => m[1])).toEqual([
      "text.totalSales", "text.conversionRate", "text.topPerformer", "shared.averageDealSize",
    ]);
    expect(PAGE_CODE).toContain(
      'data-tour={["analytics-stat-sales", "analytics-stat-conversion", "analytics-stat-top", "analytics-stat-average"][index]}',
    );
  });

  it("gives the numbers the page asks the API for", () => {
    // Sales Trend and Team Performance send no limit: the API's defaults are 3 and 20.
    expect(PAGE_CODE).toContain('useSalesTrend("weekly", dateFromStr, dateToStr);');
    expect(PAGE_CODE).toContain("useTeamPerformance(teamParams.date_from, teamParams.date_to);");
    expect(PAGE_CODE).toContain("useRanking(10);");
    expect(PAGE_CODE).toContain("useRecentActivity(5);");
    for (const language of ["id", "en"] as const) {
      const text = DICTIONARIES[language].tour.analytics;
      for (const body of [text.trend.body, text.trend.bodyPhone!, text.trendEmpty.body]) expect(body).toMatch(/\b3\b/);
      expect(text.team.body).toMatch(/\b20\b/);
      expect(text.ranking.body).toMatch(/\b10\b/);
      expect(text.activity.body).toMatch(/\b5\b/);
    }
  });

  describe("after it was seen without Won deals", () => {
    const now = Date.parse("2026-12-30T08:00:00Z");
    const { key } = ANALYTICS_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are Won deals", () => {
      const seen = after("completed", ANALYTICS_EMPTY_TOUR);
      expect(shouldAutoShow(seen, ANALYTICS_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, ANALYTICS_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when a period is empty again", () => {
      expect(shouldAutoShow(after("dismissed", ANALYTICS_EMPTY_TOUR), ANALYTICS_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", ANALYTICS_TOUR), ANALYTICS_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [
      PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR, SMART_CAPTURE_TOUR, CONTACT_TOUR,
      WA_RECIPIENT_TOUR, WA_TEMPLATE_TOUR, WA_GROUP_TOUR, WA_BROADCAST_TOUR, EMAIL_OVERVIEW_TOUR, EMAIL_SUBSCRIBER_TOUR,
      EMAIL_CAMPAIGN_TOUR, EMAIL_MAILING_LIST_TOUR, OMNICHANNEL_TOUR, COMPANY_TOUR, DASHBOARD_TOUR,
    ].map((tour) => tour.key);
    expect(keys).not.toContain(ANALYTICS_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(ANALYTICS_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(ANALYTICS_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(ANALYTICS_TOUR, ["components/analytics/AnalyticsDashboardClient.tsx"]);
  });

  it.each(["id", "en"] as const)("names buttons, boxes, cards and columns as the app does (%s)", (language) => {
    const { tour, dashboard, analyticsDashboard: page } = DICTIONARIES[language];
    const text = tour.analytics;

    expect(text.welcome.title).toContain(page.title);

    for (const label of [dashboard.last30Days, dashboard.thisMonth, dashboard.selectDateRange, page.salesTrend, page.teamPerformance]) {
      expect(text.period.body).toContain(label);
    }
    for (const label of ["CSV", "Excel", dashboard.selectFormat, dashboard.export]) expect(text.export.body).toContain(label);

    expect(text.sales.title).toBe(page.totalSales);
    expect(text.conversion.title).toBe(page.conversionRate);
    expect(text.topPerformer.title).toBe(page.topPerformer);
    expect(text.average.title).toBe(dashboard.averageDealSize);
    expect(text.trend.title).toBe(page.salesTrend);
    expect(text.team.title).toBe(page.teamPerformance);
    expect(text.ranking.title).toBe(page.ranking);
    expect(text.activity.title).toBe(page.recentActivity);

    // The other two compared cards use the comparison explained on the first.
    expect(text.sales.body).toContain(page.conversionRate);
    expect(text.sales.body).toContain(dashboard.averageDealSize);
    // In the ranking the API counts Won deals as "Deals Closed".
    expect(text.ranking.body).toContain(page.conversionRate);
    expect(text.ranking.body).toContain(page.columns.dealsClosed);
  });
});

/** A renamed or removed anchor would drop its step without any error. */
describe("the Notes guide", () => {
  const TOOLBAR = ["note-add", "note-search", "note-sort"];
  const CARDS = ["note-reminder", "note-row", "note-delete"];
  const stepsWith = (names: string[]) =>
    visibleSteps(NOTE_TOUR.steps, (step) => step.targets!.some((name) => names.includes(name))).map((step) => step.id);
  const PAGE_CODE = readFileSync("app/(app)/notes/page.tsx", "utf8").replace(/\r\n/g, "\n");
  /** The page's code from `start` up to the next `end`. */
  const slice = (start: string, end: string) => {
    const from = PAGE_CODE.indexOf(start);
    expect(from, start).toBeGreaterThan(-1);
    return PAGE_CODE.slice(from, PAGE_CODE.indexOf(end, from));
  };

  it("has 6 steps with notes", () => {
    expect(stepsWith([...TOOLBAR, ...CARDS])).toEqual(["welcome", "add", "search", "reminder", "row", "delete"]);
  });

  it("shows where the notes will appear instead of the cards while there are none", () => {
    expect(stepsWith([...TOOLBAR, "note-empty"])).toEqual(["welcome", "add", "search", "empty"]);
  });

  it("is picked from the notes shown, once a load has answered", () => {
    expect(PAGE_CODE).toContain('const [loadState, setLoadState] = useState<"loading" | "ok" | "failed">("loading");');
    expect(PAGE_CODE).toContain('setLoadState(response.ok ? "ok" : "failed");');
    expect(slice("} catch (error) {", "};")).toContain('setLoadState("failed");');
    expect(PAGE_CODE).toContain('const hasLoaded = loadState === "ok";');
    expect(PAGE_CODE).toContain("usePageTour(dataNote.length === 0 ? NOTE_EMPTY_TOUR : NOTE_TOUR, { ready: hasLoaded });");
    expect(PAGE_CODE).toContain("<TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />");
    expect(PAGE_CODE).toContain("<PageTour tour={tour} text={t.tour.notes} previews={NOTE_PREVIEWS} />");
  });

  it("highlights only the first note for what every note has", () => {
    const cardSteps = NOTE_TOUR.steps.filter((step) => (step.targets ?? []).some((name) => CARDS.includes(name)));
    expect(cardSteps.map((step) => [step.id, step.first])).toEqual([["reminder", 1], ["row", 1], ["delete", 1]]);
  });

  it("puts each anchor on the part it names", () => {
    expect(slice('data-tour="note-search"', "</div>")).toContain("placeholder={text.search}");
    expect(slice('data-tour="note-sort"', "</div>")).toContain("placeholder={text.sortBy}");
    expect(slice('data-tour="note-add"', "</AppButton>")).toContain("{text.add}");
    expect(slice('data-tour="note-empty"', "</div>")).toContain("{text.noneFound}");
    expect(slice('data-tour="note-row"', "className")).toContain("onClick={() => handleEdit(item, item.id)}");
    expect(slice('data-tour="note-reminder"', "</div>")).toContain("GetRelativeTime(");
    expect(slice('data-tour="note-delete"', "/>")).toContain("handleDelete(item);");
  });

  describe("after it was seen without notes", () => {
    const now = Date.parse("2026-12-31T08:00:00Z");
    const { key } = NOTE_TOUR;
    const after = (event: "completed" | "dismissed", { version }: TourDefinition) =>
      afterEvent(undefined, event, { key, version }, now);

    it("comes once more when there are notes", () => {
      const seen = after("completed", NOTE_EMPTY_TOUR);
      expect(shouldAutoShow(seen, NOTE_EMPTY_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(seen, NOTE_TOUR.version, now)).toBe(true);
    });

    it("stays away for who refused it, and does not come back when the list is empty again", () => {
      expect(shouldAutoShow(after("dismissed", NOTE_EMPTY_TOUR), NOTE_TOUR.version, now)).toBe(false);
      expect(shouldAutoShow(after("completed", NOTE_TOUR), NOTE_EMPTY_TOUR.version, now)).toBe(false);
    });
  });

  it("has a key of its own, which the API accepts", () => {
    const keys = [
      PRODUCT_TOUR, LEADS_TOUR, PIPELINE_TOUR, QUOTATION_TOUR, QUOTATION_APPROVAL_TOUR, SMART_CAPTURE_TOUR, CONTACT_TOUR,
      WA_RECIPIENT_TOUR, WA_TEMPLATE_TOUR, WA_GROUP_TOUR, WA_BROADCAST_TOUR, EMAIL_OVERVIEW_TOUR, EMAIL_SUBSCRIBER_TOUR,
      EMAIL_CAMPAIGN_TOUR, EMAIL_MAILING_LIST_TOUR, OMNICHANNEL_TOUR, COMPANY_TOUR, DASHBOARD_TOUR, ANALYTICS_TOUR,
    ].map((tour) => tour.key);
    expect(keys).not.toContain(NOTE_TOUR.key);
    // TOUR_KEY_PATTERN of the API (app/schemas/page_tour_schema.py), at most 64 characters.
    expect(NOTE_TOUR.key).toMatch(/^[a-z0-9]+([._-][a-z0-9]+)*$/);
    expect(NOTE_TOUR.key.length).toBeLessThanOrEqual(64);
  });

  it("points only at anchors that exist in the page's code", () => {
    expectAnchorsInCode(NOTE_TOUR, ["app/(app)/notes/page.tsx"]);
  });

  it.each(["id", "en"] as const)("names buttons, fields and menus as the app does (%s)", (language) => {
    const dictionary = DICTIONARIES[language];
    const { tour, notes, topbar, common } = dictionary;
    const text = tour.notes;
    const { form, reminderTime } = notes;

    for (const label of [notes.add, form.title, form.content, form.reminder, form.save, topbar.notifications, "255"]) {
      expect(text.add.body).toContain(label);
    }
    expect(text.add.preview).toContain(notes.add);

    // The API searches the title only, and sorts by when the note was created.
    for (const label of [notes.sortBy, notes.newest, notes.oldest]) expect(text.search.body).toContain(label);
    expect(text.search.body).not.toContain("/");

    for (const label of [
      formatText(reminderTime.inHours, { count: 3 }),
      formatText(reminderTime.inDays, { count: 2 }),
      formatText(reminderTime.daysAgo, { count: 2 }),
    ]) {
      expect(text.reminder.body).toContain(label);
    }

    for (const label of [form.editTitle, form.title, form.content, form.reminder, form.saveChanges]) {
      expect(text.row.body).toContain(label);
    }
    expect(text.delete.body).toContain(common.actions.delete);
  });
});

function expectAnchorsInCode(tour: TourDefinition, pageFiles: string[]) {
  const table = "components/ui/super-table/";
  const code = [
    ...pageFiles,
    `${table}components/FilterPanel.tsx`,
    `${table}components/SearchField.tsx`,
    `${table}components/SortControl.tsx`,
    `${table}components/TableToolbarActions.tsx`,
    `${table}components/RowActionsCell.tsx`,
    `${table}hooks/useTableConfig.tsx`,
  ].map((file) => readFileSync(file, "utf8")).join("\n");
  // As an attribute, by a condition (data-tour={isEmpty ? "deal-empty" : undefined}), by the table's helper,
  // or by a component's `tour` prop that it puts on its element (the Email Overview's StatCard).
  for (const name of tour.steps.flatMap((step) => [...(step.targets ?? []), ...(step.fallbackTargets ?? [])])) {
    expect(code, name).toMatch(
      new RegExp(`data-tour="${name}"|data-tour=\\{[^}\\n]*"${name}"|tourAnchor\\('${name}'\\)|\\btour="${name}"`),
    );
  }
}
