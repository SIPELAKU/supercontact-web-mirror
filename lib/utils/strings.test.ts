import { describe, expect, it } from "vitest";
import { strings } from "./strings";

// `data` is private in the type only.
const { en, id } = (strings as unknown as { data: Record<"en" | "id", Record<string, string>> }).data;

describe("public page texts", () => {
  // A key missing in one language shows English on the Indonesian site, or the
  // key name itself.
  it("both languages have the same keys and no empty text", () => {
    expect(Object.keys(en).filter((key) => !(key in id))).toEqual([]);
    expect(Object.keys(id).filter((key) => !(key in en))).toEqual([]);
    expect(Object.entries({ ...en, ...id }).filter(([, text]) => !text.trim())).toEqual([]);
  });

  it("placeholders match between the two languages", () => {
    const placeholders = (text: string) => (text.match(/{\d+}/g) ?? []).sort();
    for (const key of Object.keys(en)) expect([key, placeholders(id[key])]).toEqual([key, placeholders(en[key])]);
  });
});
