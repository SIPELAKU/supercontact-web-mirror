// lib/utils/kbFaq.ts
//
// The "Questions & answers" form on a KB article. Its questions, in this
// order, are the buttons on the widget's product card (page detection); a
// click sends the stored answer word for word.
//
// Not to be confused with the BE's `question_variants` / `ai_question_variants`:
// those are other ways of asking the SAME thing, for search only, with no
// answer and never shown to a visitor.

import type { KbFaqItem } from "@/lib/types/knowledge";

export const FAQ_MAX_ITEMS = 20;
export const FAQ_QUESTION_MAX = 200;
export const FAQ_ANSWER_MAX = 2000;

/** A row in the form. `key` is for React only; `id` is the BE's, kept on save. */
export interface FaqRow {
  key: string;
  id?: string;
  question: string;
  answer: string;
}

let rowSeq = 0;
export function newFaqRow(question = "", answer = ""): FaqRow {
  rowSeq += 1;
  return { key: `faq-row-${rowSeq}`, question, answer };
}

export function faqRowsFromItems(items: KbFaqItem[] | null | undefined): FaqRow[] {
  if (!Array.isArray(items)) return [];
  return items.map((item) => ({
    ...newFaqRow(String(item?.question ?? ""), String(item?.answer ?? "")),
    ...(item?.id ? { id: String(item.id) } : {}),
  }));
}

const isBlank = (row: FaqRow) => !row.question.trim() && !row.answer.trim();

/** Which half is missing on a half-filled row, by row key. Blank rows are fine: they are dropped. */
export function faqRowErrors(rows: readonly FaqRow[]): Record<string, "question" | "answer"> {
  const errors: Record<string, "question" | "answer"> = {};
  for (const row of rows) {
    if (isBlank(row)) continue;
    if (!row.question.trim()) errors[row.key] = "question";
    else if (!row.answer.trim()) errors[row.key] = "answer";
  }
  return errors;
}

/** The rows as the BE takes them: blank rows dropped, text trimmed, ids kept. */
export function faqItemsForSave(rows: readonly FaqRow[]): KbFaqItem[] {
  return rows
    .filter((row) => !isBlank(row))
    .map((row) => ({
      ...(row.id ? { id: row.id } : {}),
      question: row.question.trim(),
      answer: row.answer.trim(),
    }));
}

/** For duplicate checks: case, punctuation and extra spaces don't count. */
export function normalizeQuestion(question: string): string {
  return question
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Adds AI-written questions as new rows (empty answers) after the rows the
 * admin already has: nothing is overwritten, blank rows make way, a question
 * that is already there is skipped, and the form never passes FAQ_MAX_ITEMS.
 */
export function appendFaqQuestions(
  rows: readonly FaqRow[],
  questions: readonly string[]
): { rows: FaqRow[]; added: number } {
  const kept = rows.filter((row) => !isBlank(row));
  const seen = new Set(kept.map((row) => normalizeQuestion(row.question)).filter(Boolean));
  const next = [...kept];
  let added = 0;
  for (const raw of questions) {
    if (next.length >= FAQ_MAX_ITEMS) break;
    const question = String(raw ?? "").trim().slice(0, FAQ_QUESTION_MAX);
    const norm = normalizeQuestion(question);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    next.push(newFaqRow(question));
    added += 1;
  }
  // Nothing new: leave the form exactly as it was (blank rows included).
  return added > 0 ? { rows: next, added } : { rows: [...rows], added: 0 };
}
