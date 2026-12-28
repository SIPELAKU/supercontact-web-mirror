import { describe, expect, it } from "vitest";
import { customFieldsUpdate } from "./customFieldValues";

// API 1.196.2: a custom field left out of a PUT keeps its value, one sent as
// null is removed. So the edit forms send what the user removed as null.
describe("customFieldsUpdate", () => {
  it("sends a removed field as null and the others as they are", () => {
    expect(customFieldsUpdate({ kota: "Bandung", hobi: "Golf" }, { kota: "Bandung" })).toEqual({
      kota: "Bandung",
      hobi: null,
    });
  });

  it("sends every field as null when all were removed, never {} or nothing", () => {
    expect(customFieldsUpdate({ kota: "Bandung", hobi: "Golf" }, {})).toEqual({ kota: null, hobi: null });
  });

  it("sends a changed value and a new field", () => {
    expect(customFieldsUpdate({ kota: "Bandung" }, { kota: "Jakarta", umur: "30" })).toEqual({
      kota: "Jakarta",
      umur: "30",
    });
  });

  it("keeps an emptied field as an empty value, not as removed", () => {
    expect(customFieldsUpdate({ kota: "Bandung" }, { kota: "" })).toEqual({ kota: "" });
  });

  it("keeps typed values (number, boolean, list)", () => {
    expect(customFieldsUpdate({ umur: 30 }, { umur: 31, aktif: true, minat: ["a"] })).toEqual({
      umur: 31,
      aktif: true,
      minat: ["a"],
    });
  });

  it("sends nothing when there was no field and there is none now", () => {
    expect(customFieldsUpdate({}, {})).toBeUndefined();
    expect(customFieldsUpdate(null, {})).toBeUndefined();
    expect(customFieldsUpdate(undefined, {})).toBeUndefined();
  });

  it("sends the current fields when nothing was stored", () => {
    expect(customFieldsUpdate(null, { kota: "Bandung" })).toEqual({ kota: "Bandung" });
  });

  it("changes neither the stored nor the current fields", () => {
    const stored = { kota: "Bandung", hobi: "Golf" };
    const current = { kota: "Bandung" };
    customFieldsUpdate(stored, current);
    expect(stored).toEqual({ kota: "Bandung", hobi: "Golf" });
    expect(current).toEqual({ kota: "Bandung" });
  });
});
