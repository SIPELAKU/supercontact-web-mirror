import type { TourStep } from "./types";

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

type Rect = Pick<DOMRect, "left" | "top" | "right" | "bottom">;

/** Space between the highlighted element and the line around it. */
const PADDING = 7;
/** The line stays this far inside the window. */
const EDGE = 4;

/** The part of the page that scrolls sideways: a table that is too wide, or a board. */
const SCROLLER = ".MuiTableContainer-root, [data-tour-scroll]";

/**
 * One box around all the rects, kept inside `visible` (the visible part of the
 * table, for a row wider than the screen, or of the board) and inside the window.
 */
export function boxAround(
  rects: Rect[],
  window: { width: number; height: number },
  visible?: Rect,
): Box | null {
  if (rects.length === 0) return null;
  const left = Math.max(Math.min(...rects.map((r) => r.left)) - PADDING, visible?.left ?? EDGE, EDGE);
  const top = Math.max(Math.min(...rects.map((r) => r.top)) - PADDING, EDGE);
  const right = Math.min(
    Math.max(...rects.map((r) => r.right)) + PADDING,
    visible?.right ?? window.width - EDGE,
    window.width - EDGE,
  );
  const bottom = Math.min(Math.max(...rects.map((r) => r.bottom)) + PADDING, window.height - EDGE);
  if (right <= left || bottom <= top) return null;
  return { x: left, y: top, width: right - left, height: bottom - top };
}

export const sameBox = (a: Box | null, b: Box | null) =>
  a === b || (!!a && !!b && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height);

/** The steps to show now: those without targets, and those found on the page. */
export function visibleSteps<Id extends string>(
  steps: TourStep<Id>[],
  isOnPage: (step: TourStep<Id>) => boolean,
): TourStep<Id>[] {
  return steps.filter((step) => !step.targets || isOnPage(step));
}

/** A phone, or too low for something tall with the card above or below it. */
const isSmallWindow = () => window.innerWidth < 640 || window.innerHeight < 800;

/**
 * The step's elements on the page, or its fallback ones when none is on screen.
 * Hidden ones are skipped: a button can be there twice, one for desktop and
 * one for phones (Add Product).
 */
export function findTargets(step: TourStep): HTMLElement[] {
  const found = onScreen(step.targets);
  const elements = found.length > 0 ? found : onScreen(step.fallbackTargets);
  return elements.slice(0, (isSmallWindow() && step.firstWhenSmall) || step.first);
}

const onScreen = (names: string[] = []): HTMLElement[] => {
  if (names.length === 0) return [];
  const selector = names.map((name) => `[data-tour="${name}"]`).join(",");
  return Array.from(document.querySelectorAll<HTMLElement>(selector)).filter(
    (element) => element.getClientRects().length > 0,
  );
};

export function measureTargets(step: TourStep): Box | null {
  const elements = findTargets(step);
  const scroller = elements[0]?.closest(SCROLLER);
  return boxAround(
    elements.map((element) => element.getBoundingClientRect()),
    { width: window.innerWidth, height: window.innerHeight },
    scroller?.getBoundingClientRect(),
  );
}

/** Clear of the top bar, which stays on screen, and with room for the line. */
function scrollIntoViewClear(element: HTMLElement, options: ScrollIntoViewOptions) {
  const margin = element.style.scrollMargin;
  element.style.scrollMargin = "88px 16px 16px";
  element.scrollIntoView(options);
  element.style.scrollMargin = margin;
}

/**
 * Brings the step's elements into view: sideways too, for the row menu that a
 * wide table keeps off screen, or a card in the last column of a board. On a
 * phone the card covers the bottom, so they go to the top; in a small window
 * too when the step asks for it (`startWhenSmall`). Returns how to put the
 * page back as it was.
 */
export function scrollToTargets(step: TourStep, isPhone: boolean): () => void {
  const elements = findTargets(step);
  const element = elements[0];
  if (!element) return () => {};
  const last = elements[elements.length - 1];
  const scroller = element.closest(SCROLLER);
  const left = scroller?.scrollLeft ?? 0;
  // Space under the page, so that its last part can go up to the top as well.
  const page = document.body.style;
  if (isPhone) page.paddingBottom = `${window.innerHeight}px`;

  // The last one first, then the first: both are in view when they fit side
  // by side, such as a row's bin icon and its ⋮ at the edge of a wide table.
  if (last !== element) scrollIntoViewClear(last, { block: "nearest", inline: "nearest" });
  const toTop = isPhone || (step.startWhenSmall === true && isSmallWindow());
  scrollIntoViewClear(element, { block: toTop ? "start" : "nearest", inline: "nearest" });

  return () => {
    page.paddingBottom = "";
    if (scroller) scroller.scrollLeft = left;
  };
}

/** A window or the assistant is open, or the user is typing: not the moment. */
export function isPageBusy(): boolean {
  if (document.hidden) return true;
  // An open window stops the page from scrolling. The ones of components/ui/dialog.tsx have no dialog role.
  if (document.body.style.overflow === "hidden") return true;
  const focused = document.activeElement;
  if (focused instanceof HTMLInputElement || focused instanceof HTMLTextAreaElement) return true;
  return Array.from(document.querySelectorAll('[role="dialog"], [role="alertdialog"], .MuiModal-root')).some(
    (element) => element.getClientRects().length > 0,
  );
}
