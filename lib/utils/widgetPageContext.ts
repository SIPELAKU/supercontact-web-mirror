// lib/utils/widgetPageContext.ts
//
// Page detection in the web widget (URL mode): the article for the page the
// visitor is on, from POST /public/widget/page-context. Kept free of `@/`
// imports: the widget bundle imports it by relative path.

export interface PageQuestion {
  id: string;
  question: string;
}

/** The article for the current page, as the product card shows it. */
export interface PageArticle {
  id: string;
  title: string;
  excerpt: string | null;
  questions: PageQuestion[];
}

/**
 * The card shows every question of the article, in the article's order. The
 * cap is only a guard: an article holds at most 20 (FAQ_MAX_ITEMS in kbFaq.ts).
 */
export const PAGE_CARD_QUESTIONS = 20;

/**
 * The article out of a page-context reply, or null for "no article for this
 * page", a reply without a usable article, or anything unexpected.
 */
export function readPageArticle(reply: unknown): PageArticle | null {
  const raw = (reply as { article?: unknown } | null)?.article as Record<string, unknown> | null | undefined;
  if (!raw || typeof raw !== "object") return null;
  const id = typeof raw.id === "string" ? raw.id : "";
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  if (!id || !title) return null;
  const excerpt = typeof raw.excerpt === "string" && raw.excerpt.trim() ? raw.excerpt.trim() : null;
  const questions = (Array.isArray(raw.questions) ? raw.questions : [])
    .map((q) => q as Record<string, unknown> | null)
    .filter((q): q is Record<string, unknown> => !!q && typeof q === "object")
    .map((q) => ({
      id: typeof q.id === "string" ? q.id : "",
      question: typeof q.question === "string" ? q.question.trim() : "",
    }))
    .filter((q) => q.id && q.question)
    .slice(0, PAGE_CARD_QUESTIONS);
  return { id, title, excerpt, questions };
}

/** Questions a card lists before "See all (n)", so it stays short. */
export const PAGE_CARD_PREVIEW = 5;

/**
 * What one chat remembers about its product cards, kept with the session so a
 * move to another page of the site (a reload of the widget) keeps it.
 */
export interface PageCardMemory {
  /** Articles the visitor wrote in while on their page: their card shows compact. */
  engaged: string[];
  /** Per article, the questions asked from its card on the page the visitor is on (the widget clears it on a new page). */
  asked: Record<string, string[]>;
}

/** A guard on what the session stores: a visit never gets near it. */
const MEMORY_MAX = 50;

const ids = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x).slice(-MEMORY_MAX) : [];

/** The memory out of storage; anything unexpected reads as empty. */
export function readPageCardMemory(raw: unknown): PageCardMemory {
  const r = (raw && typeof raw === "object" ? raw : {}) as { engaged?: unknown; asked?: unknown };
  const asked: Record<string, string[]> = {};
  if (r.asked && typeof r.asked === "object" && !Array.isArray(r.asked)) {
    for (const [id, list] of Object.entries(r.asked as Record<string, unknown>).slice(-MEMORY_MAX)) {
      const got = ids(list);
      if (got.length) asked[id] = got;
    }
  }
  return { engaged: ids(r.engaged), asked };
}

/**
 * The memory after the visitor sent a message while on `articleId`'s page
 * (null: a page without an article), from that card's question `faq` if any.
 */
export function rememberPageMessage(
  memory: PageCardMemory,
  articleId: string | null,
  faq: { articleId: string; itemId: string } | null,
): PageCardMemory {
  const engaged =
    articleId && !memory.engaged.includes(articleId) ? [...memory.engaged, articleId].slice(-MEMORY_MAX) : memory.engaged;
  if (!faq) return { ...memory, engaged };
  const before = memory.asked[faq.articleId] ?? [];
  if (before.includes(faq.itemId)) return { ...memory, engaged };
  return { engaged, asked: { ...memory.asked, [faq.articleId]: [...before, faq.itemId].slice(-MEMORY_MAX) } };
}

/** The card is compact once the visitor wrote in on this product's page. */
export function isCompactPageCard(article: PageArticle, memory: PageCardMemory): boolean {
  return memory.engaged.includes(article.id);
}

/** The card's questions the visitor has not asked yet, in the article's order. */
export function remainingPageQuestions(article: PageArticle, memory: PageCardMemory): PageQuestion[] {
  const asked = memory.asked[article.id] ?? [];
  return article.questions.filter((q) => !asked.includes(q.id));
}

/** The questions a card lists, and how many "See all" opens. */
export function previewPageQuestions(
  questions: readonly PageQuestion[],
  expanded: boolean,
): { shown: PageQuestion[]; hidden: number } {
  if (expanded || questions.length <= PAGE_CARD_PREVIEW) return { shown: [...questions], hidden: 0 };
  return { shown: questions.slice(0, PAGE_CARD_PREVIEW), hidden: questions.length - PAGE_CARD_PREVIEW };
}
