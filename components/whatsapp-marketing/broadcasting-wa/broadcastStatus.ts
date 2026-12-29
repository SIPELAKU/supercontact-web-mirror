// How a broadcast's status looks: the same chip in the Broadcasting WA list
// and in the stats modal. The API's statuses are Draft, In Queue, Sent and
// Failed; Sending, Done and Completed are kept for older data. Labels come
// from the dictionary (t.waBroadcasts.statuses, keyed in lower case).

import { en } from '@/lib/constants/i18n/en';

export type BroadcastStatusLabels = typeof en.waBroadcasts.statuses;

export type BroadcastStatusColor = "default" | "primary" | "success" | "warning" | "error";

export function broadcastStatusChip(
  status: string | null | undefined,
  labels: BroadcastStatusLabels = en.waBroadcasts.statuses
): { label: string; color: BroadcastStatusColor } {
  switch ((status ?? "").trim().toLowerCase()) {
    case "draft":
      return { label: labels.draft, color: "default" };
    case "in queue":
      return { label: labels["in queue"], color: "warning" };
    case "sending":
      return { label: labels.sending, color: "primary" };
    case "sent":
    case "done":
    case "completed":
      return { label: labels.sent, color: "success" };
    case "failed":
      return { label: labels.failed, color: "error" };
    default:
      return { label: status || "-", color: "default" };
  }
}

/**
 * The API's note on why sending stopped (`error_message`), shown whenever it
 * has text, not only for Failed: a Sent broadcast can carry one as well. The
 * text is the API's own and stays as it is.
 */
export function broadcastErrorNote(broadcast: {
  status?: string | null;
  error_message?: string | null;
}): { message: string; failed: boolean } | null {
  const message = broadcast.error_message?.trim();
  if (!message) return null;
  return { message, failed: (broadcast.status ?? "").trim().toLowerCase() === "failed" };
}
