// lib/store/salesChanges.ts
"use client";

// "A sales or marketing record was saved from outside this page" (the
// assistant), so the pages that show it can load their list again. Contacts have their
// own signal (lib/store/contactChanges.ts).

import { useEffect, useRef } from "react";
import { create } from "zustand";

export type SalesRecordKind =
  | "lead"
  | "deal"
  | "product"
  | "quotation"
  | "recipient"
  | "broadcast_group"
  | "broadcast"
  | "subscriber"
  | "mailing_list"
  | "campaign"
  | "note";

interface SalesChange {
  kind: SalesRecordKind | null;
  recordId: string | null;
}

interface SalesChangesState extends SalesChange {
  // Goes up on every change; kind and recordId say whose.
  version: number;
  markSalesChanged: (kind: SalesRecordKind, recordId: string) => void;
}

export const useSalesChanges = create<SalesChangesState>()((set) => ({
  version: 0,
  kind: null,
  recordId: null,
  markSalesChanged: (kind, recordId) => set((state) => ({ version: state.version + 1, kind, recordId })),
}));

/** Whether a page showing `kinds` (or only the record `recordId`) has to load again. */
export function isChangeFor(change: SalesChange, kinds: readonly SalesRecordKind[], recordId?: string): boolean {
  if (!change.kind || !kinds.includes(change.kind)) return false;
  return !recordId || change.recordId === recordId;
}

/**
 * Calls `onChanged` when a record of one of these kinds was saved while this
 * page is open; with `recordId`, only for that record. Not on mount: the page
 * loads itself.
 */
export function useSalesChanged(kinds: readonly SalesRecordKind[], onChanged: () => void, recordId?: string) {
  const version = useSalesChanges((state) => state.version);
  const seen = useRef(version);
  const latest = useRef({ kinds, onChanged, recordId });
  latest.current = { kinds, onChanged, recordId };

  useEffect(() => {
    if (version === seen.current) return;
    seen.current = version;
    const page = latest.current;
    if (isChangeFor(useSalesChanges.getState(), page.kinds, page.recordId)) page.onChanged();
  }, [version]);
}
