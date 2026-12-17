// lib/utils/assistantPosition.ts
//
// Where the assistant's button and panel sit. The button starts in the bottom
// right corner and can be dragged anywhere, so it never blocks a Save button;
// the panel opens next to it. Same sizes and rules as the web widget
// (widget/src/widget.ts).

export interface Point {
  left: number;
  top: number;
}

export interface Viewport {
  width: number;
  height: number;
}

export const LAUNCHER_SIZE = 56;
export const PANEL_WIDTH = 380;
export const PANEL_HEIGHT = 560;
// At this width and below the panel covers the screen.
export const FULL_SCREEN_WIDTH = 480;
// A press that moves less than this is a click, not a drag.
export const DRAG_THRESHOLD = 6;

const MARGIN = 8;
const GAP = 12;
const STORAGE_KEY = "smartsales.assistant.position";

const between = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

/** Keeps the button on screen, also after the window got smaller. */
export function clampLauncher(point: Point, viewport: Viewport): Point {
  return {
    left: between(point.left, MARGIN, viewport.width - LAUNCHER_SIZE - MARGIN),
    top: between(point.top, MARGIN, viewport.height - LAUNCHER_SIZE - MARGIN),
  };
}

/** The panel beside a dragged button: on the roomier side, fully on screen. */
export function panelPosition(launcher: Point, viewport: Viewport): Point {
  const width = Math.min(PANEL_WIDTH, viewport.width - 2 * MARGIN);
  const height = Math.min(PANEL_HEIGHT, viewport.height - 2 * MARGIN);
  const onRight = launcher.left + LAUNCHER_SIZE / 2 > viewport.width / 2;
  const onBottom = launcher.top > viewport.height / 2;
  return {
    left: between(
      onRight ? launcher.left + LAUNCHER_SIZE - width : launcher.left,
      MARGIN,
      viewport.width - width - MARGIN,
    ),
    top: between(
      onBottom ? launcher.top - GAP - height : launcher.top + LAUNCHER_SIZE + GAP,
      MARGIN,
      viewport.height - height - MARGIN,
    ),
  };
}

type KeyValueStore = Pick<Storage, "getItem" | "setItem">;

/** Where the button was dragged to; null = never, or unreadable. */
export function readLauncherPosition(store: KeyValueStore | null | undefined): Point | null {
  try {
    const saved = JSON.parse(store?.getItem(STORAGE_KEY) ?? "null");
    return Number.isFinite(saved?.left) && Number.isFinite(saved?.top) ? { left: saved.left, top: saved.top } : null;
  } catch {
    return null;
  }
}

export function writeLauncherPosition(store: KeyValueStore | null | undefined, point: Point): void {
  try {
    store?.setItem(STORAGE_KEY, JSON.stringify(point));
  } catch {
    // Storage blocked: the button is back in its corner after a reload.
  }
}
