import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { PRODUCT_TABLE } from "@/lib/tours/products";
import { checkNoRecordData, checkPreviews } from "./previewChecks";
import { PRODUCT_PREVIEWS } from "./ProductPreviews";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const TABLE_CODE = readFileSync("components/product/ProductTable.tsx", "utf8");

/** The ids of `t.products.<group>` that ProductTable uses as `property`, in order. */
const idsInTable = (property: string, group: string) =>
  Array.from(TABLE_CODE.matchAll(new RegExp(`${property}: text\\.${group}\\.(\\w+)`, "g")), (match) => match[1]);

describe("the pictures of the Products guide", () => {
  // They are drawn, not photographed: a new column or action has to be added
  // to PRODUCT_TABLE too.
  it("have the columns and row actions of the real table", () => {
    expect(idsInTable("header", "columns")).toEqual(PRODUCT_TABLE.columns);
    expect(idsInTable("label", "rowActions")).toEqual(PRODUCT_TABLE.rowActions);

    const sortable = TABLE_CODE.split("header: text.columns.")
      .slice(1)
      .filter((column) => !column.split("accessor")[0].includes("enableSorting: false"))
      .map((column) => column.match(/^\w+/)![0]);
    expect(sortable).toEqual(PRODUCT_TABLE.sortable);
  });

  checkPreviews("products", PRODUCT_PREVIEWS);
  checkNoRecordData(PRODUCT_PREVIEWS, ["add", "row", "variants"]);
});
