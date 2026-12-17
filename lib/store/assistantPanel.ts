// lib/store/assistantPanel.ts
"use client";

// Whether the assistant's panel is open. Outside the panel itself because the
// import progress cards share its corner and move out of the way.

import { create } from "zustand";

interface AssistantPanelState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

export const useAssistantPanel = create<AssistantPanelState>()((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));
