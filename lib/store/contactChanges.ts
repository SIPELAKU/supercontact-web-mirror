// lib/store/contactChanges.ts
"use client";

// "A contact was saved from outside this page" (the assistant), so the contact
// list and the contact's own page can load it again. Imports have their own
// signal (lib/store/importWatch.ts).

import { useEffect, useRef } from "react";
import { create } from "zustand";

interface ContactChangesState {
  // Goes up on every change; contactId says whose.
  version: number;
  contactId: string | null;
  markContactChanged: (contactId: string | null) => void;
}

export const useContactChanges = create<ContactChangesState>()((set) => ({
  version: 0,
  contactId: null,
  markContactChanged: (contactId) => set((state) => ({ version: state.version + 1, contactId })),
}));

/**
 * Calls `onChanged` when a contact was saved while this page is open; with
 * `contactId`, only for that contact. Not on mount: the page loads itself.
 */
export function useContactChanged(onChanged: () => void, contactId?: string) {
  const version = useContactChanges((state) => state.version);
  const seen = useRef(version);
  const latest = useRef(onChanged);
  latest.current = onChanged;

  useEffect(() => {
    if (version === seen.current) return;
    seen.current = version;
    if (contactId && useContactChanges.getState().contactId !== contactId) return;
    latest.current();
  }, [version, contactId]);
}
