/**
 * Whether a new card or question box may take the keyboard: not while the user
 * works outside the chat, or has a message half typed.
 */
export function canTakeFocus(box: HTMLElement): boolean {
  const active = document.activeElement;
  if (!active || active === document.body || box.contains(active)) return true;
  const inPanel = !!box.closest("[role=dialog]")?.contains(active);
  return inPanel && !(active instanceof HTMLTextAreaElement && active.value);
}
