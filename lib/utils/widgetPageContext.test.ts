import { describe, expect, it } from "vitest";
import { nextChatPageCard, readPageArticle, takeCardsBefore, type PageArticle } from "./widgetPageContext";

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

describe("nextChatPageCard", () => {
  it("adds a card only when the product changed", () => {
    expect(nextChatPageCard(article, null, 5)).toEqual({ article, at: 5 });
    expect(nextChatPageCard(article, "other", 5)?.article.id).toBe("a1");
    expect(nextChatPageCard(article, "a1", 5)).toBeNull();
    expect(nextChatPageCard(null, "a1", 5)).toBeNull();
  });
});

describe("takeCardsBefore", () => {
  const c1 = { article, at: 100 };
  const c2 = { article: { ...article, id: "a2" }, at: 300 };

  it("puts a card before the first message sent after it", () => {
    expect(takeCardsBefore([c1, c2], 200)).toEqual({ before: [c1], rest: [c2] });
  });

  it("puts every card before a message that is still sending", () => {
    expect(takeCardsBefore([c1, c2], null)).toEqual({ before: [c1, c2], rest: [] });
  });
});
