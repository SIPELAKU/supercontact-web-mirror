// lib/utils/assistantPosition.ts
//
// Where the assistant's button and panel sit. The button starts in the bottom
// right corner. It can be dragged, so it never blocks a Save button, and
// dropping it moves it to the nearest side; the panel opens next to it.

export interface Point {
  left: number;
  top: number;
}

/** Where the button rests: against one side, at a height. The side is kept, not
 *  a left offset, so the button stays on it when the window changes width. */
export interface Dock {
  side: "left" | "right";
  top: number;
}

export interface Viewport {
  width: number;
  height: number;
}

export const LAUNCHER_SIZE = 56;
export const PANEL_WIDTH = 440;
export const PANEL_HEIGHT = 720;
// At this width and below the panel covers the screen.
export const FULL_SCREEN_WIDTH = 480;
// A press that moves less than this is a click, not a drag.
export const DRAG_THRESHOLD = 6;

// Distance to the edges of the screen, the same as the default corner.
export const EDGE = 20;
// How close to the middle of the bottom edge a dropped button is hidden.
export const TRASH_REACH = 110;
const GAP = 12;
const STORAGE_KEY = "smartsales.assistant.position";

const between = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

/** Keeps the button on screen, also after the window got smaller. */
export function clampLauncher(point: Point, viewport: Viewport): Point {
  return {
    left: between(point.left, EDGE, viewport.width - LAUNCHER_SIZE - EDGE),
    top: between(point.top, EDGE, viewport.height - LAUNCHER_SIZE - EDGE),
  };
}

/** The side nearest to where the button was dropped. */
export function dockAt(point: Point, viewport: Viewport): Dock {
  const side = point.left + LAUNCHER_SIZE / 2 < viewport.width / 2 ? "left" : "right";
  return { side, top: clampLauncher(point, viewport).top };
}

export function dockedPoint(dock: Dock, viewport: Viewport): Point {
  return clampLauncher({ left: dock.side === "left" ? 0 : viewport.width, top: dock.top }, viewport);
}

/** The panel next to the button, fully on screen: above or below it, or beside
 *  it when the button is too close to the middle for the panel's height. */
export function panelPosition(launcher: Point, viewport: Viewport): Point {
  const width = Math.min(PANEL_WIDTH, viewport.width - 2 * EDGE);
  // Leaves room for a button in a corner, like the panel's max-height.
  const height = Math.min(PANEL_HEIGHT, viewport.height - LAUNCHER_SIZE - GAP - 2 * EDGE);
  const onRight = launcher.left + LAUNCHER_SIZE / 2 > viewport.width / 2;
  const above = launcher.top - GAP - height;
  const below = launcher.top + LAUNCHER_SIZE + GAP;
  const lowest = viewport.height - height - EDGE;
  const beside = above < EDGE && below > lowest;
  const shift = beside ? LAUNCHER_SIZE + GAP : 0;
  return {
    left: between(
      onRight ? launcher.left + LAUNCHER_SIZE - width - shift : launcher.left + shift,
      EDGE,
      viewport.width - width - EDGE,
    ),
    top: beside
      ? between(launcher.top + LAUNCHER_SIZE - height, EDGE, lowest)
      : above >= EDGE
        ? above
        : below,
  };
}

/** Whether the dragged button would be hidden if it was dropped here. */
export function isOverTrash(launcher: Point, viewport: Viewport): boolean {
  const x = launcher.left + LAUNCHER_SIZE / 2 - viewport.width / 2;
  const y = launcher.top + LAUNCHER_SIZE / 2 - viewport.height;
  return Math.hypot(x, y) <= TRASH_REACH;
}

type KeyValueStore = Pick<Storage, "getItem" | "setItem">;

/** Where the button was dragged to; null = never, or unreadable. A position
 *  saved before the button had sides ({left, top}) goes to its nearest one. */
export function readLauncherPosition(store: KeyValueStore | null | undefined, viewport: Viewport): Dock | null {
  try {
    const saved = JSON.parse(store?.getItem(STORAGE_KEY) ?? "null");
    if (!Number.isFinite(saved?.top)) return null;
    if (saved.side === "left" || saved.side === "right") return { side: saved.side, top: saved.top };
    return Number.isFinite(saved.left) ? dockAt(saved, viewport) : null;
  } catch {
    return null;
  }
}

export function writeLauncherPosition(store: KeyValueStore | null | undefined, dock: Dock): void {
  try {
    store?.setItem(STORAGE_KEY, JSON.stringify(dock));
  } catch {
    // Storage blocked: the button is back in its corner after a reload.
  }
}
