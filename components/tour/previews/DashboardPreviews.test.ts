import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { DEFAULT_PRODUCT_RANGE } from "@/components/dashboard/productPerformance";
import { DASHBOARD_PREVIEWS, DETAIL_COLUMNS, TOP_DEAL_COLUMNS } from "./DashboardPreviews";
import { between, checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const PAGE_CODE = read("components/dashboard/DashboardClient.tsx");
const DETAIL_CODE = read("components/dashboard/ProductPerformanceDetailModal.tsx");
const PICTURES_CODE = read("components/tour/previews/DashboardPreviews.tsx");

const ids = (code: string, pattern: RegExp) => Array.from(code.matchAll(pattern), (m) => m[1]);

describe("the pictures of the Home dashboard guide", () => {
  // They are drawn, not photographed: a new column has to be added to the picture too.
  it("have the Detail window's columns, in its order", () => {
    expect(ids(between(DETAIL_CODE, "const columns", "[text]"), /header: text\.(\w+)/g)).toEqual(DETAIL_COLUMNS);
  });

  it("open the Detail window on the card's first period", () => {
    expect(PAGE_CODE).toContain("useState<ProductRange>(DEFAULT_PRODUCT_RANGE)");
    expect(PAGE_CODE).toContain("initialRange={productRange}");
    expect(PICTURES_CODE).toContain("text.productRanges[DEFAULT_PRODUCT_RANGE]");
    expect(DEFAULT_PRODUCT_RANGE).toBe("this_month");
  });

  it("have the Top Deal table's columns, in its order", () => {
    expect(ids(between(PAGE_CODE, "<TableHead>", "</TableHead>"), /t\.dashboard\.columns\.(\w+)/g)).toEqual(TOP_DEAL_COLUMNS);
  });

  it("draw a won status in the page's green", () => {
    expect(PAGE_CODE).toContain('if (s.includes("won")) return { color: "#16a34a", bg: "#dcfce7" };');
    expect(PICTURES_CODE).toContain("bg-[#dcfce7]");
    expect(PICTURES_CODE).toContain("text-[#16a34a]");
  });

  checkPreviews("dashboard", DASHBOARD_PREVIEWS);
  checkNoRecordData(DASHBOARD_PREVIEWS, ["productDetail", "topDealsEmpty"]);
});
