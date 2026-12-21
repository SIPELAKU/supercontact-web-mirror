import { describe, expect, it } from "vitest";
import {
  clampLauncher,
  dockAt,
  dockedPoint,
  EDGE,
  isOverTrash,
  LAUNCHER_SIZE,
  PANEL_HEIGHT,
  PANEL_WIDTH,
  panelPosition,
  readLauncherPosition,
  TRASH_REACH,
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

describe("the side the button rests on", () => {
  const right = DESKTOP.width - LAUNCHER_SIZE - EDGE;

  it("is the nearest one, never the middle", () => {
    expect(dockAt({ left: 300, top: 300 }, DESKTOP)).toEqual({ side: "left", top: 300 });
    expect(dockAt({ left: 1100, top: 300 }, DESKTOP)).toEqual({ side: "right", top: 300 });
    const middle = (DESKTOP.width - LAUNCHER_SIZE) / 2;
    expect(dockAt({ left: middle - 1, top: 300 }, DESKTOP).side).toBe("left");
    expect(dockAt({ left: middle, top: 300 }, DESKTOP).side).toBe("right");
  });

  it("keeps the same distance to every edge", () => {
    expect(dockedPoint({ side: "left", top: 300 }, DESKTOP)).toEqual({ left: EDGE, top: 300 });
    expect(dockedPoint({ side: "right", top: 300 }, DESKTOP)).toEqual({ left: right, top: 300 });
    expect(dockedPoint(dockAt({ left: 0, top: 0 }, DESKTOP), DESKTOP).top).toBe(EDGE);
    expect(dockedPoint(dockAt({ left: 0, top: 5000 }, DESKTOP), DESKTOP).top).toBe(
      DESKTOP.height - LAUNCHER_SIZE - EDGE,
    );
  });

  it("stays the same when the window gets much wider or smaller", () => {
    const dock = dockAt({ left: 1100, top: 700 }, DESKTOP);
    const wide = { width: 3840, height: 1600 };
    expect(dockedPoint(dock, wide)).toEqual({ left: 3840 - LAUNCHER_SIZE - EDGE, top: 700 });
    const small = { width: 400, height: 500 };
    expect(dockedPoint(dock, small)).toEqual({
      left: 400 - LAUNCHER_SIZE - EDGE,
      top: 500 - LAUNCHER_SIZE - EDGE,
    });
  });
});

describe("panelPosition", () => {
  it("stays on screen and clear of the button, wherever the button is", () => {
    const panel = { width: PANEL_WIDTH, height: PANEL_HEIGHT };
    for (const launcher of [
      { left: 20, top: 20 },
      { left: 1364, top: 20 },
      { left: 20, top: 824 },
      { left: 1364, top: 824 },
    ]) {
      const point = panelPosition(launcher, DESKTOP);
      expect(onScreen(point, panel)).toBe(true);
      const above = point.top + PANEL_HEIGHT <= launcher.top;
      const below = point.top >= launcher.top + LAUNCHER_SIZE;
      expect(above || below).toBe(true);
    }
  });

  it("opens beside a button halfway down a side, without covering it", () => {
    for (const side of ["left", "right"] as const) {
      const launcher = dockedPoint({ side, top: 420 }, DESKTOP);
      const point = panelPosition(launcher, DESKTOP);
      expect(onScreen(point, { width: PANEL_WIDTH, height: PANEL_HEIGHT })).toBe(true);
      const clear =
        side === "left"
          ? point.left >= launcher.left + LAUNCHER_SIZE
          : point.left + PANEL_WIDTH <= launcher.left;
      expect(clear).toBe(true);
    }
  });

  it("a laptop screen: the shorter panel still ends above a button in the corner", () => {
    const laptop = { width: 1366, height: 640 };
    const launcher = dockedPoint({ side: "right", top: 9999 }, laptop);
    const point = panelPosition(launcher, laptop);
    expect(point.top).toBe(EDGE);
    expect(point.left + PANEL_WIDTH).toBe(launcher.left + LAUNCHER_SIZE);
  });

  it("a window shorter than the panel still shows its top", () => {
    expect(panelPosition({ left: 700, top: 200 }, { width: 1000, height: 400 }).top).toBeGreaterThanOrEqual(0);
  });
});

describe("the trash at the bottom of the screen", () => {
  const middle = (DESKTOP.width - LAUNCHER_SIZE) / 2;
  const highest = DESKTOP.height - TRASH_REACH - LAUNCHER_SIZE / 2;

  it("takes a button close to the middle of the bottom edge", () => {
    expect(isOverTrash({ left: middle, top: highest }, DESKTOP)).toBe(true);
    expect(isOverTrash({ left: middle, top: highest - 1 }, DESKTOP)).toBe(false);
    expect(isOverTrash({ left: middle + 30, top: highest }, DESKTOP)).toBe(false);
  });

  it("can be reached at the lowest place the button goes", () => {
    expect(isOverTrash(clampLauncher({ left: middle, top: 9999 }, DESKTOP), DESKTOP)).toBe(true);
  });

  it("never takes a button resting at a side, also on a phone", () => {
    const phone = { width: 360, height: 640 };
    for (const viewport of [DESKTOP, phone]) {
      for (const side of ["left", "right"] as const) {
        for (const top of [viewport.height / 2, viewport.height]) {
          expect(isOverTrash(dockedPoint({ side, top }, viewport), viewport)).toBe(false);
        }
      }
    }
  });
});

describe("the remembered position", () => {
  const store = (initial: string | null = null) => {
    let value = initial;
    return { getItem: () => value, setItem: (_: string, next: string) => void (value = next) };
  };

  it("comes back as it was saved", () => {
    const memory = store();
    expect(readLauncherPosition(memory, DESKTOP)).toBeNull();
    writeLauncherPosition(memory, { side: "left", top: 30 });
    expect(readLauncherPosition(memory, DESKTOP)).toEqual({ side: "left", top: 30 });
  });

  it("a position saved before the button had sides goes to the nearest one", () => {
    expect(readLauncherPosition(store('{"left":500,"top":300}'), DESKTOP)).toEqual({ side: "left", top: 300 });
    expect(readLauncherPosition(store('{"left":900,"top":300}'), DESKTOP)).toEqual({ side: "right", top: 300 });
  });

  it("anything unreadable means the default corner", () => {
    for (const value of ["{", "null", "5", '{"left":"1","top":2}', '{"left":1}', '{"side":"left"}', '{"side":"top","top":5}']) {
      expect(readLauncherPosition(store(value), DESKTOP)).toBeNull();
    }
    expect(readLauncherPosition(null, DESKTOP)).toBeNull();
  });
});
