// lib/utils/deflectionReport.ts
//
// The share of ended bot chats that needed no agent, as shown to clients. The
// API works it out; null until it sends the number, so the card keeps its old
// figure rather than showing a false 0%. `caption` is the "{resolved} of
// {total} chats" text of the app language, English by default.

import { en } from "@/lib/constants/i18n/en";
import { formatText } from "@/lib/utils/language";

export function resolvedWithoutAgentView(
  summary:
    | {
        resolved_without_agent?: number | null;
        ended_bot_chats?: number | null;
        resolved_without_agent_pct?: number | null;
      }
    | null
    | undefined,
  caption: string = en.supportAnalytics.conversations.resolvedCaption,
): { pct: string; caption: string } | null {
  const pct = summary?.resolved_without_agent_pct;
  if (typeof pct !== "number") return null;
  return {
    pct: `${pct.toFixed(1)}%`,
    caption: formatText(caption, {
      resolved: summary?.resolved_without_agent ?? 0,
      total: summary?.ended_bot_chats ?? 0,
    }),
  };
}
