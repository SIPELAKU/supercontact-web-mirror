// A copy in this browser of "this guide need not open again", so the API is not
// asked on every reload. The server stays the one that counts: how often and
// when a guide was shown is never kept here.

import type { PageTourEvent, PageTourStatus } from "@/lib/api/page-tours";
import { finalStatus, type FinalStatus } from "./rules";

type KeyValueStore = Pick<Storage, "getItem" | "setItem">;

export interface SavedChoice {
  // limit: shown as often as allowed. Only known here, never sent.
  status: FinalStatus;
  version: number;
  // false: the server does not have it yet. Sent again on the next visit.
  sent: boolean;
}

const STATUSES: FinalStatus[] = ["completed", "dismissed", "limit"];

/** Per user: a browser can be shared. */
const storageKey = (userId: string) => `smartsales.page-tours.${userId}`;

export function browserStore(): KeyValueStore | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function readAll(store: KeyValueStore | null, userId: string): Record<string, unknown> {
  try {
    const saved = JSON.parse(store?.getItem(storageKey(userId)) ?? "{}");
    return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

export function readChoice(store: KeyValueStore | null, userId: string, tourKey: string): SavedChoice | null {
  const choice = readAll(store, userId)[tourKey] as SavedChoice | null | undefined;
  const isValid = !!choice && STATUSES.includes(choice.status) && typeof choice.version === "number";
  return isValid ? { status: choice.status, version: choice.version, sent: choice.sent !== false } : null;
}

export function saveChoice(store: KeyValueStore | null, userId: string, tourKey: string, choice: SavedChoice): void {
  try {
    store?.setItem(storageKey(userId), JSON.stringify({ ...readAll(store, userId), [tourKey]: choice }));
  } catch {
    // A full or blocked storage: the server still has it.
  }
}

/** Whether the choice also holds for this version of the guide. */
export const isFinal = (choice: SavedChoice | null, version: number): boolean =>
  !!choice && (choice.status === "dismissed" || choice.version >= version);

/**
 * Copies what the server answered. `received` is the event it answered to: a
 * choice it has not received yet stays, to be sent again.
 */
export function copyFromServer(
  store: KeyValueStore | null,
  userId: string,
  status: PageTourStatus,
  received?: PageTourEvent,
): void {
  const current = readChoice(store, userId, status.tour_key);
  const isUnsent = !!current && !current.sent;
  if (isUnsent && current.status !== received) return;

  const final = finalStatus(status);
  if (final) saveChoice(store, userId, status.tour_key, { status: final, version: status.version, sent: true });
  // Received, but too old to change anything there.
  else if (isUnsent) saveChoice(store, userId, status.tour_key, { ...current, sent: true });
}
