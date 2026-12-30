import type { QaSubjectItem } from "@/lib/api/qa";
import { formatText, valueLabel } from "@/lib/utils/language";

/**
 * The search after the field changed. Picking fills the field with the
 * subject's name: that is no search, the last one stays.
 */
export function searchAfterInput(current: string, input: string, reason: string): string {
  if (reason === "input") return input;
  if (reason === "clear" || !input) return "";
  return current;
}

/** The picked subject stays an option while another search is listed. */
export function optionsWithPicked(picked: QaSubjectItem | null, found: readonly QaSubjectItem[]): QaSubjectItem[] {
  return picked && !found.some((o) => o.id === picked.id) ? [picked, ...found] : [...found];
}

/** First line of a subject: a ticket's number and title, or a conversation's title. */
export function subjectTitle(item: QaSubjectItem, noTitle: string): string {
  return [item.code, item.title?.trim() || noTitle].filter(Boolean).join(" · ");
}

/** What the field shows once a subject is picked: its first line and who it is with. */
export function subjectLabel(item: QaSubjectItem, noTitle: string): string {
  return [subjectTitle(item, noTitle), item.contact_name].filter(Boolean).join(" · ");
}

/**
 * Second line: the customer, the channel (a conversation's), the agent and
 * when it started. Names come as the API gives them.
 */
export function subjectDetails(
  item: QaSubjectItem,
  options: { channels: Record<string, string>; agent: string; locale: string },
): string {
  const created = item.created_at ? new Date(item.created_at) : null;
  return [
    item.contact_name,
    item.channel_type ? valueLabel(options.channels, item.channel_type) : null,
    item.agent_name ? formatText(options.agent, { agent: item.agent_name }) : null,
    created && !Number.isNaN(created.getTime())
      ? created.toLocaleString(options.locale, {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
