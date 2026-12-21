// lib/store/assistantPanel.ts
"use client";

// Whether the assistant's panel is open, and whether its round button was
// dropped on the trash. Outside the widget itself because the top bar opens the
// panel too, and the import progress cards move out of its way. Only `hidden`
// survives a reload (localStorage `smartsales.assistant.panel`).

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface AssistantPanelState {
  open: boolean;
  hidden: boolean;
  // Replies that came in while the panel was closed.
  unread: number;
  setOpen: (open: boolean) => void;
  setHidden: (hidden: boolean) => void;
  setUnread: (unread: number) => void;
}

export const useAssistantPanel = create<AssistantPanelState>()(
  persist(
    (set) => ({
      open: false,
      hidden: false,
      unread: 0,
      // Opening the chat brings its round button back.
      setOpen: (open) => set(open ? { open, hidden: false } : { open }),
      setHidden: (hidden) => set({ hidden }),
      setUnread: (unread) => set({ unread }),
    }),
    {
      name: "smartsales.assistant.panel",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ hidden: state.hidden }),
    },
  ),
);
