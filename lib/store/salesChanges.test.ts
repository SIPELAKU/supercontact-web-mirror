import { beforeEach, describe, expect, it } from "vitest";
import { isChangeFor, useSalesChanges } from "./salesChanges";

const store = () => useSalesChanges.getState();

beforeEach(() => useSalesChanges.setState({ version: 0, kind: null, recordId: null }));

describe("markSalesChanged", () => {
  it("counts every change, also the same record twice", () => {
    store().markSalesChanged("deal", "d1");
    store().markSalesChanged("deal", "d1");

    expect(store()).toMatchObject({ version: 2, kind: "deal", recordId: "d1" });
  });

  it("keeps the newest change", () => {
    store().markSalesChanged("deal", "d1");
    store().markSalesChanged("product", "p1");

    expect(store()).toMatchObject({ kind: "product", recordId: "p1" });
  });
});

describe("isChangeFor", () => {
  it("is false before anything was saved", () => {
    expect(isChangeFor(store(), ["lead", "deal", "product", "quotation"])).toBe(false);
  });

  it("matches a page that shows this kind of record", () => {
    const change = { kind: "product", recordId: "p1" } as const;

    expect(isChangeFor(change, ["product"])).toBe(true);
    expect(isChangeFor(change, ["lead", "deal", "product"])).toBe(true);
    expect(isChangeFor(change, ["quotation"])).toBe(false);
  });

  it("matches a record's own page only for that record", () => {
    const change = { kind: "quotation", recordId: "q1" } as const;

    expect(isChangeFor(change, ["quotation"], "q1")).toBe(true);
    expect(isChangeFor(change, ["quotation"], "q2")).toBe(false);
  });

  it("does not match another kind that has the same id", () => {
    expect(isChangeFor({ kind: "lead", recordId: "x" }, ["quotation"], "x")).toBe(false);
  });
});
