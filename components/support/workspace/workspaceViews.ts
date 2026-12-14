// View presets for the agent workspace's left rail. Each view is just a
// filter preset fed into useConversationInbox - selecting one pre-fills the
// queue's base filter state (status + assignment), which the queue's own
// priority/channel/status chips then refine on top of.

import { ConversationStatus } from "@/lib/types/omnichannel";

export type WorkspaceViewId =
  | "assigned_to_me"
  | "live_unassigned"
  | "all_open"
  | "solved"
  | "snoozed";

// Custom (persisted, per-tenant) saved views live in a distinct id namespace
// so their selection state never collides with the built-in preset ids above.
export type SavedViewSelectionId = `saved:${string}`;
export type WorkspaceActiveId = WorkspaceViewId | SavedViewSelectionId;

export function toSavedViewSelectionId(id: string): SavedViewSelectionId {
  return `saved:${id}`;
}

export function isSavedViewSelectionId(id: string): id is SavedViewSelectionId {
  return id.startsWith("saved:");
}

// Labels are in the dictionary: workspace.views[id] and
// workspace.viewGroups[group].
export type WorkspaceViewGroup = "myWork" | "teamQueues";

export interface WorkspaceView {
  id: WorkspaceViewId;
  group: WorkspaceViewGroup;
  // Highlights the view in an "urgent" treatment (Live & unassigned).
  live?: boolean;
  filters: {
    status?: ConversationStatus;
    assigned_to_me?: boolean;
    unassigned?: boolean;
  };
}

export const WORKSPACE_VIEWS: WorkspaceView[] = [
  {
    id: "assigned_to_me",
    group: "myWork",
    filters: { assigned_to_me: true },
  },
  {
    id: "live_unassigned",
    group: "teamQueues",
    live: true,
    filters: { unassigned: true, status: "open" },
  },
  {
    id: "all_open",
    group: "teamQueues",
    filters: { status: "open" },
  },
  {
    id: "solved",
    group: "teamQueues",
    filters: { status: "solved" },
  },
  {
    id: "snoozed",
    group: "myWork",
    filters: { status: "snoozed" },
  },
];
