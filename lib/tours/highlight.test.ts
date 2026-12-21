import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { boxAround, sameBox, visibleSteps } from "./highlight";
import { LEADS_TOUR } from "./leads";
import { PRODUCT_TOUR } from "./products";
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

/** A renamed or removed anchor would drop its step without any error. */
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
  for (const name of tour.steps.flatMap((step) => step.targets ?? [])) {
    expect(code.includes(`data-tour="${name}"`) || code.includes(`tourAnchor('${name}')`), name).toBe(true);
  }
}
