"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  clampLauncher,
  dockAt,
  dockedPoint,
  DRAG_THRESHOLD,
  FULL_SCREEN_WIDTH,
  panelPosition,
  readLauncherPosition,
  writeLauncherPosition,
  type Dock,
  type Point,
  type Viewport,
} from "@/lib/utils/assistantPosition";

// Without the page's scrollbar, like the CSS that places the default corner.
const browserViewport = (): Viewport => ({
  width: document.documentElement.clientWidth,
  height: document.documentElement.clientHeight,
});

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * The assistant's button can be dragged; dropped, it goes to the nearest side
 * and stays there (this browser). `launcher` / `panel` are null in the default
 * corner, where the CSS places them. Call `wasDragged()` in onClick: a drag ends
 * in a click too.
 */
export function useLauncherPosition() {
  const [dock, setDock] = useState<Dock | null>(null);
  // Where the button is while it is being dragged.
  const [drag, setDrag] = useState<Point | null>(null);
  const [viewport, setViewport] = useState<Viewport | null>(null);
  const press = useRef<{ x: number; y: number; grab: Point } | null>(null);
  const moved = useRef(false);
  const lastPoint = useRef<Point | null>(null);

  useEffect(() => {
    const measure = () => setViewport(browserViewport());
    setDock(readLauncherPosition(browserStorage(), browserViewport()));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    moved.current = false;
    if (event.button !== 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    press.current = {
      x: event.clientX,
      y: event.clientY,
      grab: { left: event.clientX - box.left, top: event.clientY - box.top },
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const start = press.current;
    if (!start) return;
    if (!moved.current && Math.hypot(event.clientX - start.x, event.clientY - start.y) < DRAG_THRESHOLD) return;
    moved.current = true;
    lastPoint.current = clampLauncher(
      { left: event.clientX - start.grab.left, top: event.clientY - start.grab.top },
      browserViewport(),
    );
    setDrag(lastPoint.current);
  };

  const onPointerEnd = () => {
    if (press.current && moved.current && lastPoint.current) {
      const dropped = dockAt(lastPoint.current, browserViewport());
      setDock(dropped);
      writeLauncherPosition(browserStorage(), dropped);
    }
    press.current = null;
    setDrag(null);
  };

  const launcher = drag ?? (dock && viewport ? dockedPoint(dock, viewport) : null);
  const panel = launcher && viewport && viewport.width > FULL_SCREEN_WIDTH ? panelPosition(launcher, viewport) : null;

  return {
    launcher,
    panel,
    dragging: drag !== null,
    wasDragged: () => moved.current,
    handlers: { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd },
  };
}
