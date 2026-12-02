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

/** A product card shown in the chat when the visitor moved to another product. Display only. */
export interface ChatPageCard {
  article: PageArticle;
  /** When it appeared (ms), to place it between the messages. */
  at: number;
}

/**
 * The card to add to the chat for a newly detected article, or null: only when
 * the product CHANGED from the last one the chat showed (`lastShownId`, kept
 * with the session), so reloading the same page adds nothing.
 */
export function nextChatPageCard(
  article: PageArticle | null,
  lastShownId: string | null | undefined,
  now: number,
): ChatPageCard | null {
  if (!article || article.id === lastShownId) return null;
  return { article, at: now };
}

/**
 * Splits off the cards that belong before a message sent at `sentAt` (ms).
 * A message without a time yet (still sending) comes after every card.
 */
export function takeCardsBefore(
  cards: readonly ChatPageCard[],
  sentAt: number | null,
): { before: ChatPageCard[]; rest: ChatPageCard[] } {
  if (sentAt === null) return { before: [...cards], rest: [] };
  return {
    before: cards.filter((c) => c.at < sentAt),
    rest: cards.filter((c) => c.at >= sentAt),
  };
}
