// The buttons of the assistant's cards.
const BUTTON =
  "inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[10px] px-3 py-2 text-[12.5px] font-bold leading-tight transition " +
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5479EE] focus-visible:ring-offset-1 disabled:cursor-default disabled:opacity-55";

export const PRIMARY_BUTTON = `${BUTTON} bg-[#5479EE] text-white enabled:hover:brightness-105`;
export const OUTLINE_BUTTON = `${BUTTON} border border-[#5479EE]/40 bg-white text-[#4563C3] enabled:hover:bg-[#5479EE]/10 dark:text-[var(--dk-accent)]`;
export const ICON_BUTTON =
  "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5479EE]";

// A link in a card, to the record it is about.
export const TEXT_LINK = "font-medium text-[#4563C3] hover:underline dark:text-[var(--dk-accent)]";
