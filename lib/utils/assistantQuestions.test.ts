import { describe, expect, it } from "vitest";
import type { AssistantQuestion } from "@/lib/api/assistant";
import { emptyDraft, isAnswered, pickOption, pickOther, toAnswer } from "./assistantQuestions";

const question = (over: Partial<AssistantQuestion> = {}): AssistantQuestion => ({
  id: "q1",
  header: "Kontak",
  question: "Budi yang mana?",
  multi_select: false,
  options: [
    { id: "o1", label: "Budi Santoso" },
    { id: "o2", label: "Budi Hartono" },
  ],
  other_label: "Lainnya (ketik sendiri)",
  ...over,
});

describe("one answer", () => {
  const q = question();

  it("a new pick replaces the old one", () => {
    const draft = pickOption(q, pickOption(q, emptyDraft(q), "o1"), "o2");
    expect(toAnswer(q, draft)).toEqual({ question_id: "q1", option_ids: ["o2"], other_text: null });
  });

  it("'Lainnya' replaces an option, and needs text", () => {
    const other = pickOther(q, pickOption(q, emptyDraft(q), "o1"));
    expect(isAnswered(other)).toBe(false);
    expect(isAnswered({ ...other, otherText: "   " })).toBe(false);
    expect(toAnswer(q, { ...other, otherText: " Budi Raharjo " })).toEqual({
      question_id: "q1",
      option_ids: [],
      other_text: "Budi Raharjo",
    });
  });

  it("text typed before going back to an option is not sent", () => {
    const draft = pickOption(q, { ...pickOther(q, emptyDraft(q)), otherText: "Budi Raharjo" }, "o1");
    expect(toAnswer(q, draft)).toEqual({ question_id: "q1", option_ids: ["o1"], other_text: null });
  });
});

describe("several answers", () => {
  const q = question({ multi_select: true });

  it("picks add up, a second click takes one away", () => {
    const both = pickOption(q, pickOption(q, emptyDraft(q), "o1"), "o2");
    expect(both.optionIds).toEqual(["o1", "o2"]);
    const none = pickOption(q, pickOption(q, both, "o1"), "o2");
    expect(isAnswered(none)).toBe(false);
  });

  it("'Lainnya' goes along with the options, and can be taken away", () => {
    const draft = { ...pickOther(q, pickOption(q, emptyDraft(q), "o1")), otherText: "Sari" };
    expect(toAnswer(q, draft)).toEqual({ question_id: "q1", option_ids: ["o1"], other_text: "Sari" });
    expect(toAnswer(q, pickOther(q, draft)).other_text).toBeNull();
  });

  it("'Lainnya' left empty does not hold back the other picks", () => {
    const draft = pickOther(q, pickOption(q, emptyDraft(q), "o1"));
    expect(isAnswered(draft)).toBe(true);
    expect(toAnswer(q, draft)).toEqual({ question_id: "q1", option_ids: ["o1"], other_text: null });
    expect(isAnswered(pickOption(q, draft, "o1"))).toBe(false);
  });
});

describe("without options", () => {
  it("'Lainnya' is picked from the start and stays picked", () => {
    for (const multi_select of [false, true]) {
      const q = question({ options: [], multi_select });
      expect(emptyDraft(q).other).toBe(true);
      expect(pickOther(q, emptyDraft(q)).other).toBe(true);
      expect(isAnswered(emptyDraft(q))).toBe(false);
    }
  });
});
