import type { Dictionary } from "@/lib/constants/i18n";
import type { TourDefinition } from "./types";

export type NoteTourStepId = keyof Dictionary["tour"]["notes"];

/**
 * The guide of /notes, in the order it is shown. Notes are the user's own (the
 * API keeps them per user, with no permission), so it is the same for
 * everyone. The page is a list of cards, not a table: its anchors are its own.
 * The steps about a note need one in the list; without any, `empty` takes
 * their place.
 */
export const NOTE_TOUR: TourDefinition<NoteTourStepId> = {
  key: "notes",
  // Raise it by 2: the number below it is the guide without notes.
  version: 2,
  steps: [
    { id: "welcome" },
    { id: "add", targets: ["note-add"] },
    { id: "search", targets: ["note-search", "note-sort"] },
    // Before the card itself: what the yellow label on every note says.
    { id: "reminder", targets: ["note-reminder"], first: 1, placement: "bottom-start" },
    // Under the page header, the first note of a low laptop screen has no room for the card.
    { id: "row", targets: ["note-row"], first: 1, startWhenSmall: true, placement: "bottom-start" },
    { id: "delete", targets: ["note-delete"], first: 1, placement: "left" },
    { id: "empty", targets: ["note-empty"] },
  ],
};

/** The same guide while the user has no note: who finished it sees the full one once there are notes. */
export const NOTE_EMPTY_TOUR: TourDefinition<NoteTourStepId> = {
  ...NOTE_TOUR,
  version: NOTE_TOUR.version - 1,
};
