// lib/utils/assistantOutsideClick.ts
//
// Tells a click outside the assistant's panel from every other one. No React,
// so it is tested on its own (assistantOutsideClick.test.ts).

export interface OutsideClick {
  /** Any press on the page; pressInside follows when it was on the assistant. */
  press: () => void;
  pressInside: () => void;
  /** True when this click should close the panel. `detail` is the event's: 0 for the keyboard or code. */
  click: (detail: number) => boolean;
}

/**
 * Goes by where the press started: selecting text in the chat and letting go
 * outside it does not count, and scrolling the page never becomes a click.
 */
export function createOutsideClick(): OutsideClick {
  let outside = false;
  return {
    press: () => {
      outside = true;
    },
    pressInside: () => {
      outside = false;
    },
    click: (detail) => {
      if (detail === 0) return false;
      const closes = outside;
      outside = false;
      return closes;
    },
  };
}

/** One for the app: the button in the top bar counts as inside as well. */
export const assistantOutsideClick = createOutsideClick();
