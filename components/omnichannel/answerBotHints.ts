// components/omnichannel/answerBotHints.ts
//
// Without AI the answer bot only sends a list of matching article titles. That
// reads like a broken bot, and it is what visitors get by default: AI stays off
// until someone ticks "Use AI to compose an answer". These decide where to say so.

import { en, type Dictionary } from "@/lib/constants/i18n/en";
import type { BotPlaygroundAskResponse } from "@/lib/types/botPlayground";
import { formatText } from "@/lib/utils/language";

/** The hint texts in the app language (botPlayground.hints). */
type HintTexts = Dictionary["botPlayground"]["hints"];

/** Settings: the answer bot is on, but it can only list article titles. */
export function isTitleListOnly(config: {
  answer_bot_enabled: boolean;
  answer_bot_use_llm: boolean;
}): boolean {
  return config.answer_bot_enabled && !config.answer_bot_use_llm;
}

/** Playground: this reply is the article list only because AI was off for the test. */
export function isAiOffArticleList(
  result: Pick<BotPlaygroundAskResponse, "reply_source" | "effective_config">
): boolean {
  return result.reply_source === "articles" && result.effective_config?.use_llm === false;
}

/** Playground: how the bot read a follow-up question. Empty when its first
 *  search was strong, or when the API does not report it. */
export function followUpRows(
  result: Pick<BotPlaygroundAskResponse, "topik_sama" | "cari" | "alasan_tanya_balik">,
  text: HintTexts = en.botPlayground.hints
): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  if (typeof result.topik_sama === "boolean") {
    rows.push({ label: text.sameTopic, value: result.topik_sama ? text.yes : text.no });
  }
  const searched = result.cari?.trim();
  if (searched) rows.push({ label: text.searchedFor, value: searched });
  const reason = result.alasan_tanya_balik?.trim();
  if (reason) rows.push({ label: text.askedBack, value: reason });
  return rows;
}

/** Playground: why the AI wrote no answer, from the API's `fallback_reason`
 *  (BE-7). null when it did answer, when the API does not say, and for AI off
 *  on an article list - isAiOffArticleList already explains that one. */
export function fallbackReasonHint(
  result: Pick<BotPlaygroundAskResponse, "reply_source" | "effective_config" | "fallback_reason">,
  text: HintTexts = en.botPlayground.hints
): string | null {
  const reason = result.fallback_reason;
  if (!reason || result.reply_source === "llm") return null;
  if (reason === "llm_off" && isAiOffArticleList(result)) return null;
  return (text.fallback as Record<string, string>)[reason] ?? formatText(text.fallbackOther, { reason });
}
