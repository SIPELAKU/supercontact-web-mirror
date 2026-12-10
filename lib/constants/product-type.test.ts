import { describe, expect, it } from "vitest";
import { PRODUCT_TYPE_VALUES, productTypeOptions, readProductType } from "./product-type";
import { id } from "./i18n/id";

describe("productTypeOptions", () => {
  it("is English by default", () => {
    expect(productTypeOptions()).toEqual([
      { value: "goods", label: "Goods" },
      { value: "service", label: "Service" },
      { value: "subscription", label: "Subscription" },
      { value: "bundle", label: "Bundle" },
      { value: "digital", label: "Digital" },
    ]);
  });

  it("takes the labels of a language, the values stay the API's", () => {
    const options = productTypeOptions(id.products.types);
    expect(options.map((o) => o.value)).toEqual(PRODUCT_TYPE_VALUES);
    expect(options.find((o) => o.value === "service")?.label).toBe("Jasa");
  });

  it("reads a filter value back to the enum", () => {
    expect(readProductType("bundle")).toBe("bundle");
    expect(readProductType("Paket")).toBeUndefined();
  });
});
