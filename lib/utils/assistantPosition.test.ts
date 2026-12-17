import { describe, expect, it } from "vitest";
import {
  clampLauncher,
  LAUNCHER_SIZE,
  PANEL_HEIGHT,
  PANEL_WIDTH,
  panelPosition,
  readLauncherPosition,
  writeLauncherPosition,
  type Point,
} from "./assistantPosition";

const DESKTOP = { width: 1440, height: 900 };

const onScreen = (point: Point, size: { width: number; height: number }, viewport = DESKTOP) =>
  point.left >= 0 &&
  point.top >= 0 &&
  point.left + size.width <= viewport.width &&
  point.top + size.height <= viewport.height;

describe("clampLauncher", () => {
  it("leaves a button on the screen where it is", () => {
    expect(clampLauncher({ left: 500, top: 300 }, DESKTOP)).toEqual({ left: 500, top: 300 });
  });

  it("brings a button back after the window got smaller", () => {
    const small = { width: 600, height: 400 };
    const point = clampLauncher({ left: 1300, top: 800 }, small);
    expect(onScreen(point, { width: LAUNCHER_SIZE, height: LAUNCHER_SIZE }, small)).toBe(true);
  });
});

describe("panelPosition", () => {
  it("stays on screen and clear of the button, wherever the button is", () => {
    const panel = { width: PANEL_WIDTH, height: PANEL_HEIGHT };
    for (const launcher of [
      { left: 8, top: 8 },
      { left: 1376, top: 8 },
      { left: 8, top: 836 },
      { left: 1376, top: 836 },
    ]) {
      const point = panelPosition(launcher, DESKTOP);
      expect(onScreen(point, panel)).toBe(true);
      const above = point.top + PANEL_HEIGHT <= launcher.top;
      const below = point.top >= launcher.top + LAUNCHER_SIZE;
      expect(above || below).toBe(true);
    }
  });

  it("a window shorter than the panel still shows its top", () => {
    expect(panelPosition({ left: 700, top: 200 }, { width: 1000, height: 400 }).top).toBeGreaterThanOrEqual(0);
  });
});

describe("the remembered position", () => {
  const store = (initial: string | null = null) => {
    let value = initial;
    return { getItem: () => value, setItem: (_: string, next: string) => void (value = next) };
  };

  it("comes back as it was saved", () => {
    const memory = store();
    expect(readLauncherPosition(memory)).toBeNull();
    writeLauncherPosition(memory, { left: 20, top: 30 });
    expect(readLauncherPosition(memory)).toEqual({ left: 20, top: 30 });
  });

  it("anything unreadable means the default corner", () => {
    for (const value of ["{", "null", "5", '{"left":"1","top":2}', '{"left":1}']) {
      expect(readLauncherPosition(store(value))).toBeNull();
    }
    expect(readLauncherPosition(null)).toBeNull();
  });
});
