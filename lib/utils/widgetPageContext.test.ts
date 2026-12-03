import { describe, expect, it } from "vitest";
import {
  isCompactPageCard,
  PAGE_CARD_PREVIEW,
  previewPageQuestions,
  readPageArticle,
  readPageCardMemory,
  remainingPageQuestions,
  rememberPageMessage,
  type PageArticle,
  type PageCardMemory,
} from "./widgetPageContext";

const article: PageArticle = {
  id: "a1",
  title: "Paket Website eCommerce",
  excerpt: "Toko online siap jual.",
  questions: [{ id: "q1", question: "Berapa harganya?" }],
};

describe("readPageArticle", () => {
  it("reads the article with all its questions, in order", () => {
    const got = readPageArticle({
      article: {
        id: "a1",
        title: " Paket Website eCommerce ",
        excerpt: "Toko online siap jual.",
        questions: [
          { id: "q1", question: "Berapa harganya?" },
          { id: "q2", question: "Berapa lama?" },
          { id: "q3", question: "Bisa custom?" },
        ],
      },
    });
    expect(got?.title).toBe("Paket Website eCommerce");
    expect(got?.questions.map((q) => q.id)).toEqual(["q1", "q2", "q3"]);
  });

  it("stops at the guard of 20 questions", () => {
    const questions = Array.from({ length: 25 }, (_, i) => ({ id: `q${i}`, question: `Q${i}` }));
    expect(readPageArticle({ article: { id: "a1", title: "T", questions } })?.questions).toHaveLength(20);
  });

  it("drops questions without an id or text, and an empty excerpt", () => {
    const got = readPageArticle({
      article: { id: "a1", title: "T", excerpt: "  ", questions: [{ id: "", question: "x" }, { id: "q", question: " " }, null] },
    });
    expect(got).toEqual({ id: "a1", title: "T", excerpt: null, questions: [] });
  });

  it("is null when there is no usable article", () => {
    expect(readPageArticle({ article: null })).toBeNull();
    expect(readPageArticle({ article: { id: "a1", title: "" } })).toBeNull();
    expect(readPageArticle({})).toBeNull();
    expect(readPageArticle(null)).toBeNull();
  });
});

const empty: PageCardMemory = { engaged: [], asked: {} };

describe("readPageCardMemory", () => {
  it("reads what the session stored", () => {
    const mem = { engaged: ["a1"], asked: { a1: ["q1"] } };
    expect(readPageCardMemory(mem)).toEqual(mem);
  });

  it("reads missing or broken values as empty", () => {
    expect(readPageCardMemory(undefined)).toEqual(empty);
    expect(readPageCardMemory("x")).toEqual(empty);
    expect(readPageCardMemory({ engaged: [1, "", "a1"], asked: { a1: "q1", a2: [null, "q2"], a3: [] } })).toEqual({
      engaged: ["a1"],
      asked: { a2: ["q2"] },
    });
  });
});

describe("rememberPageMessage", () => {
  it("marks the product as written in, and the question as asked", () => {
    const mem = rememberPageMessage(empty, "a1", { articleId: "a1", itemId: "q1" });
    expect(mem).toEqual({ engaged: ["a1"], asked: { a1: ["q1"] } });
    expect(isCompactPageCard(article, mem)).toBe(true);
  });

  it("a typed message only marks the product", () => {
    expect(rememberPageMessage(empty, "a1", null)).toEqual({ engaged: ["a1"], asked: {} });
  });

  it("a page without an article changes nothing", () => {
    expect(rememberPageMessage(empty, null, null)).toEqual(empty);
  });

  it("does not repeat an id", () => {
    const once = rememberPageMessage(empty, "a1", { articleId: "a1", itemId: "q1" });
    expect(rememberPageMessage(once, "a1", { articleId: "a1", itemId: "q1" })).toEqual(once);
  });

  it("does not change the memory it was given", () => {
    const mem: PageCardMemory = { engaged: [], asked: {} };
    rememberPageMessage(mem, "a1", { articleId: "a1", itemId: "q1" });
    expect(mem).toEqual(empty);
  });
});

describe("card questions", () => {
  const many: PageArticle = {
    ...article,
    questions: Array.from({ length: 8 }, (_, i) => ({ id: `q${i + 1}`, question: `Q${i + 1}` })),
  };

  it("a new product shows full, with every question", () => {
    expect(isCompactPageCard(many, empty)).toBe(false);
    expect(remainingPageQuestions(many, empty)).toHaveLength(8);
  });

  it("drops the questions already asked, keeping the order", () => {
    const mem = { engaged: ["a1"], asked: { a1: ["q2", "q5"] } };
    expect(remainingPageQuestions(many, mem).map((q) => q.id)).toEqual(["q1", "q3", "q4", "q6", "q7", "q8"]);
  });

  it("lists the first few, then See all opens the rest", () => {
    const qs = many.questions;
    expect(previewPageQuestions(qs, false)).toEqual({ shown: qs.slice(0, PAGE_CARD_PREVIEW), hidden: 8 - PAGE_CARD_PREVIEW });
    expect(previewPageQuestions(qs, true)).toEqual({ shown: qs, hidden: 0 });
    expect(previewPageQuestions(qs.slice(0, PAGE_CARD_PREVIEW), false).hidden).toBe(0);
  });
});
