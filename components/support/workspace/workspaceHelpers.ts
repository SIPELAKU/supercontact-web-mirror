// Shared pure helpers for the Support Desk agent workspace
// (components/support/workspace/*). No JSX here - icon rendering lives in the
// components; this module only returns labels, colour tokens and formatted
// strings so the design stays consistent across the queue row, the thread
// header and the context panel.

import {
  ChannelType,
  Conversation,
  ConversationListItem,
  ConversationStatus,
  ConversationPriority,
  ConversationSlaSummary,
} from "@/lib/types/omnichannel";
import { en, type Dictionary } from "@/lib/constants/i18n/en";
import { formatText } from "@/lib/utils/language";

// Re-export the unified channel union so existing `import { ChannelType } from
// "./workspaceHelpers"` sites keep working - the definition lives in
// lib/types/omnichannel.ts.
export type { ChannelType };

// Deterministic avatar palette (brand blue first, then a small warm/cool
// spread) so a given contact always gets the same colour across panes.
const AVATAR_PALETTE = [
  "#5479EE",
  "#D9600A",
  "#128A5B",
  "#8B5CF6",
  "#D33A3F",
  "#0EA5E9",
  "#DB2777",
  "#0D9488",
];

export function getInitials(name?: string | null): string {
  const trimmed = (name || "").trim();
  if (!trimmed) return "?";
  return (
    trimmed
      .split(/\s+/)
      .filter(Boolean)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "?"
  );
}

export function avatarColor(seed?: string | null): string {
  const s = seed || "";
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = (hash << 5) - hash + s.charCodeAt(i);
    hash |= 0;
  }
  return AVATAR_PALETTE[Math.abs(hash) % AVATAR_PALETTE.length];
}

// The panel gets two copies of the selected conversation: the queue row (the
// list polls every 30s) and the fetched detail (refetched on every WS update).
// Both helpers prefer the detail, so a change pushed over WS shows at once.

// Email from the web widget's pre-chat form; null when there is none.
export function visitorEmail(
  conversation: Pick<Conversation, "external_contact_email"> | undefined,
  item: Pick<ConversationListItem, "external_contact_email">,
): string | null {
  return (conversation?.external_contact_email || item.external_contact_email || "").trim() || null;
}

// Contact behind "View full profile". A bot-only widget chat has none until a
// person takes part; the WS "contact_linked" update refetches the detail first.
export function profileContactId(
  conversation: Pick<Conversation, "contact_id"> | undefined,
  item: Pick<ConversationListItem, "contact_id">,
): string | null {
  return conversation?.contact_id || item.contact_id || null;
}

// Owner of the conversation. The detail wins even when it says "nobody"
// (null): an unassign must show at once too. Only a detail without the field
// (not loaded yet) falls back to the queue row. Since ASG-1 a staff reply sets
// the owner of a widget chat, and the reply refetches the detail, not the row.
export function assigneeId(
  conversation: Pick<Conversation, "assigned_user_id"> | undefined,
  item: Pick<ConversationListItem, "assigned_user_id">,
): string | null {
  if (conversation && conversation.assigned_user_id !== undefined) return conversation.assigned_user_id;
  return item.assigned_user_id ?? null;
}

// Compact "2m / 5h / 3d / 12 Aug" relative time for the queue rows. `text`
// and `locale` give the words and the month name in the app language
// (English by default, as the Contact page still calls it).
export function formatRelativeTime(
  iso?: string | null,
  text: Dictionary["workspace"]["relativeTime"] = en.workspace.relativeTime,
  locale?: string,
): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const diffMs = Date.now() - then;
  const min = Math.floor(diffMs / 60000);
  if (min < 1) return text.now;
  if (min < 60) return formatText(text.minute, { n: min });
  const hr = Math.floor(min / 60);
  if (hr < 24) return formatText(text.hour, { n: hr });
  const day = Math.floor(hr / 24);
  if (day < 7) return formatText(text.day, { n: day });
  return new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short" });
}

// The English labels below are kept for the Contact page; the Workspace
// takes its labels from the dictionary (workspace.statuses, .priorities,
// .channels).
export interface StatusMeta {
  label: string;
  pill: string; // Tailwind classes for the status pill
  dot: string; // dot colour class
}

export const STATUS_META: Record<ConversationStatus, StatusMeta> = {
  open: { label: "Open", pill: "text-blue-600 bg-blue-50", dot: "bg-blue-500" },
  snoozed: { label: "Snoozed", pill: "text-purple-600 bg-purple-50", dot: "bg-purple-500" },
  solved: { label: "Solved", pill: "text-emerald-600 bg-emerald-50", dot: "bg-emerald-500" },
  closed: { label: "Closed", pill: "text-gray-500 bg-gray-100", dot: "bg-gray-400" },
  archived: { label: "Archived", pill: "text-amber-600 bg-amber-50", dot: "bg-amber-500" },
};

export interface PriorityMeta {
  label: string;
  className: string; // text colour for the flag + label
}

export const PRIORITY_META: Record<ConversationPriority, PriorityMeta> = {
  urgent: { label: "Urgent", className: "text-red-600" },
  high: { label: "High", className: "text-orange-600" },
  normal: { label: "Normal", className: "text-gray-500" },
  low: { label: "Low", className: "text-gray-400" },
};

export interface ChannelMeta {
  label: string;
  badge: string; // background colour class for the little channel chip
}

export const CHANNEL_META: Record<ChannelType, ChannelMeta> = {
  web_widget: { label: "Web widget", badge: "bg-[#5479EE]" },
  whatsapp: { label: "WhatsApp", badge: "bg-[#25D366]" },
  email: { label: "Email", badge: "bg-[#8B5CF6]" },
  sms: { label: "SMS", badge: "bg-[#F59E0B]" },
  // Facebook brand blue - Messenger conversations live in the Workspace
  // (PSID identity, no contact), same as web_widget.
  messenger: { label: "Messenger", badge: "bg-[#1877F2]" },
  // Instagram brand pink/magenta - IG DMs follow the Messenger precedent
  // (IGSID identity, no contact), so they live in the Workspace too.
  instagram: { label: "Instagram", badge: "bg-[#E1306C]" },
};

// ---------------------------------------------------------------------------
// Conversation SLA (Conversation SLA Phase 3).
//
// Pure helpers that turn a computed `ConversationSlaSummary` into the single
// most-relevant countdown chip (queue rows) or a per-target status (context
// panel). Tones reuse the workspace's status/priority palette: green (ok) /
// amber (warn, <15 min left) / red (breach).
// ---------------------------------------------------------------------------
export type SlaTone = "ok" | "warn" | "breach";

// Under 15 minutes remaining flips an on-track target to the amber "warn" tone.
const SLA_WARN_THRESHOLD_MS = 15 * 60 * 1000;

export interface SlaToneMeta {
  chip: string; // full pill: background + text, for the compact queue chip
  text: string; // text colour only, for inline labels
}

export const SLA_TONE_META: Record<SlaTone, SlaToneMeta> = {
  ok: { chip: "bg-emerald-50 text-emerald-700", text: "text-emerald-600" },
  warn: { chip: "bg-amber-50 text-amber-700", text: "text-amber-600" },
  breach: { chip: "bg-red-50 text-red-700", text: "text-red-600" },
};

function slaTone(breached: boolean, remainingMs: number): SlaTone {
  if (breached) return "breach";
  if (remainingMs < SLA_WARN_THRESHOLD_MS) return "warn";
  return "ok";
}

export interface SlaChipState {
  label: "FR" | "Res";
  dueAt: string | null;
  remainingMs: number;
  tone: SlaTone;
}

// The single most-relevant pending target for a conversation, or null when
// there's nothing to chase (both targets met, or no policy). First response
// takes precedence until met, then resolution while still pending.
export function getSlaChipState(
  sla: ConversationSlaSummary | null | undefined,
  now: number
): SlaChipState | null {
  if (!sla) return null;

  if (!sla.first_response_met) {
    const dueAt = sla.first_response_due_at;
    const remainingMs = dueAt ? new Date(dueAt).getTime() - now : 0;
    return { label: "FR", dueAt, remainingMs, tone: slaTone(sla.first_response_breached, remainingMs) };
  }

  if (!sla.resolution_met) {
    const dueAt = sla.resolution_due_at;
    const remainingMs = dueAt ? new Date(dueAt).getTime() - now : 0;
    return { label: "Res", dueAt, remainingMs, tone: slaTone(sla.resolution_breached, remainingMs) };
  }

  return null;
}

export interface SlaTargetState {
  dueAt: string | null;
  remainingMs: number;
  tone: SlaTone;
  statusLabel: string; // "Met" | "Breached" | "Due in mm:ss"
}

// Per-target (first response / resolution) status for the context panel, where
// both rows are shown regardless of which one is currently in flight.
export function getSlaTargetState(
  met: boolean,
  breached: boolean,
  dueAt: string | null,
  now: number,
  text: Dictionary["workspace"]["sla"] = en.workspace.sla,
): SlaTargetState {
  const remainingMs = dueAt ? new Date(dueAt).getTime() - now : 0;
  if (breached) {
    return { dueAt, remainingMs, tone: "breach", statusLabel: text.breached };
  }
  if (met) {
    return { dueAt, remainingMs, tone: "ok", statusLabel: text.met };
  }
  const tone: SlaTone = remainingMs < SLA_WARN_THRESHOLD_MS ? "warn" : "ok";
  return { dueAt, remainingMs, tone, statusLabel: formatText(text.dueIn, { time: formatSlaRemaining(remainingMs) }) };
}

// mm:ss under an hour, H:mm at/over an hour, with a leading "-" once overdue.
export function formatSlaRemaining(remainingMs: number): string {
  const overdue = remainingMs < 0;
  const totalSeconds = Math.floor(Math.abs(remainingMs) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const sign = overdue ? "-" : "";
  if (hours > 0) {
    return `${sign}${hours}:${String(minutes).padStart(2, "0")}`;
  }
  return `${sign}${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
