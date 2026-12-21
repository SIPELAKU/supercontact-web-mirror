import type { PageTourEvent, PageTourStatus } from "@/lib/api/page-tours";

/** A guide closed without finishing comes back after a day, three times in all. */
export const MAX_SHOWN = 3;
export const SHOW_AGAIN_AFTER_MS = 24 * 60 * 60 * 1000;

/** Whether the guide opens by itself. `version` is the one this page has. */
export function shouldAutoShow(status: PageTourStatus | undefined, version: number, now: number): boolean {
  if (!status) return true;
  if (status.status === "dismissed") return false;
  // An older page than the user has seen is a tab that was not reloaded.
  if (version !== status.version) return version > status.version;
  if (status.status === "completed" || status.shown_count >= MAX_SHOWN) return false;
  return now - Date.parse(status.last_shown_at) >= SHOW_AGAIN_AFTER_MS;
}

export type FinalStatus = "completed" | "dismissed" | "limit";

/** Why the guide will not open again, or null when it still can. */
export function finalStatus(status: PageTourStatus): FinalStatus | null {
  if (status.status !== "seen") return status.status;
  return status.shown_count >= MAX_SHOWN ? "limit" : null;
}

/** What the server will have after this event, to use until it answers. */
export function afterEvent(
  current: PageTourStatus | undefined,
  event: PageTourEvent,
  { key, version }: { key: string; version: number },
  now: number,
): PageTourStatus {
  const last_shown_at = new Date(now).toISOString();
  const first: PageTourStatus = {
    tour_key: key,
    version,
    status: event === "shown" ? "seen" : event,
    shown_count: 1,
    last_shown_at,
  };
  if (!current) return first;
  if (current.status === "dismissed") return current;
  if (event === "dismissed") {
    return { ...current, status: "dismissed", version: Math.max(version, current.version) };
  }
  if (version < current.version) return current;
  if (event === "completed") return { ...current, status: "completed", version };
  if (version > current.version) return first;
  return current.status === "completed"
    ? current
    : { ...current, shown_count: current.shown_count + 1, last_shown_at };
}
