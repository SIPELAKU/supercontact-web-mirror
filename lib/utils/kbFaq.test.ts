import { describe, expect, it } from "vitest";
import {
  FAQ_MAX_ITEMS,
  appendFaqQuestions,
  faqItemsForSave,
  faqRowErrors,
  faqRowsFromItems,
  newFaqRow,
  normalizeQuestion,
} from "./kbFaq";

describe("faqRowsFromItems", () => {
  it("keeps the BE id and order, and gives each row its own key", () => {
    const rows = faqRowsFromItems([
      { id: "a", question: "Berapa harganya?", answer: "Rp 7.500.000" },
      { question: "Berapa lama?", answer: "14 hari" },
    ]);
    expect(rows.map((r) => [r.id, r.question])).toEqual([
      ["a", "Berapa harganya?"],
      [undefined, "Berapa lama?"],
    ]);
    expect(new Set(rows.map((r) => r.key)).size).toBe(2);
  });

  it("reads a missing list (older API) as no rows", () => {
    expect(faqRowsFromItems(undefined)).toEqual([]);
  });
});

describe("faqRowErrors / faqItemsForSave", () => {
  const full = { ...newFaqRow("Bisa dicicil?", "Bisa, per termin."), id: "x" };
  const blank = newFaqRow("  ", " ");
  const noAnswer = newFaqRow("Ada promo?", "");
  const noQuestion = newFaqRow("", "Diskon 10%");

  it("flags only the missing half of a half-filled row; blank rows are fine", () => {
    expect(faqRowErrors([full, blank, noAnswer, noQuestion])).toEqual({
      [noAnswer.key]: "answer",
      [noQuestion.key]: "question",
    });
  });

  it("drops blank rows, trims, and keeps ids", () => {
    const padded = newFaqRow("  Berapa lama?  ", " 14 hari kerja ");
    expect(faqItemsForSave([full, blank, padded])).toEqual([
      { id: "x", question: "Bisa dicicil?", answer: "Bisa, per termin." },
      { question: "Berapa lama?", answer: "14 hari kerja" },
    ]);
  });
});

describe("appendFaqQuestions", () => {
  it("adds new questions after the existing rows, with empty answers", () => {
    const existing = newFaqRow("Berapa harganya?", "Rp 7.500.000");
    const { rows, added } = appendFaqQuestions([existing], ["Berapa lama?", "Bisa custom desain?"]);
    expect(added).toBe(2);
    expect(rows[0]).toBe(existing);
    expect(rows.slice(1).map((r) => [r.question, r.answer])).toEqual([
      ["Berapa lama?", ""],
      ["Bisa custom desain?", ""],
    ]);
  });

  it("skips a question already there, ignoring case and punctuation, and repeats in the reply", () => {
    const existing = newFaqRow("Berapa harganya?", "Rp 7.500.000");
    const { rows, added } = appendFaqQuestions([existing], ["berapa HARGANYA", "Ada promo?", "ada promo"]);
    expect(added).toBe(1);
    expect(rows.map((r) => r.question)).toEqual(["Berapa harganya?", "Ada promo?"]);
  });

  it("replaces blank rows (a new article's empty first row)", () => {
    const { rows } = appendFaqQuestions([newFaqRow()], ["Berapa harganya?"]);
    expect(rows.map((r) => r.question)).toEqual(["Berapa harganya?"]);
  });

  it("leaves the form untouched when nothing new came back", () => {
    const blank = newFaqRow();
    const existing = newFaqRow("Berapa harganya?", "x");
    const { rows, added } = appendFaqQuestions([existing, blank], ["Berapa harganya?", "  "]);
    expect(added).toBe(0);
    expect(rows).toEqual([existing, blank]);
  });

  it("never goes past the maximum number of rows", () => {
    const start = Array.from({ length: FAQ_MAX_ITEMS - 1 }, (_, i) => newFaqRow(`Q${i}`, "a"));
    const { rows, added } = appendFaqQuestions(start, ["New 1", "New 2", "New 3"]);
    expect(added).toBe(1);
    expect(rows).toHaveLength(FAQ_MAX_ITEMS);
  });
});

describe("normalizeQuestion", () => {
  it("keeps letters and digits of any script", () => {
    expect(normalizeQuestion("  Harga  paket 2026?! ")).toBe("harga paket 2026");
  });
});
