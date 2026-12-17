"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  clampLauncher,
  DRAG_THRESHOLD,
  FULL_SCREEN_WIDTH,
  panelPosition,
  readLauncherPosition,
  writeLauncherPosition,
  type Point,
  type Viewport,
} from "@/lib/utils/assistantPosition";

const browserViewport = (): Viewport => ({ width: window.innerWidth, height: window.innerHeight });

function browserStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * The assistant's button can be dragged, and stays where it was dropped (this
 * browser). `launcher` / `panel` are null in the default corner, where the
 * CSS places them. Call `wasDragged()` in onClick: a drag ends in a click too.
 */
export function useLauncherPosition() {
  const [chosen, setChosen] = useState<Point | null>(null);
  const [viewport, setViewport] = useState<Viewport | null>(null);
  const [dragging, setDragging] = useState(false);
  const press = useRef<{ x: number; y: number; grab: Point } | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    const measure = () => setViewport(browserViewport());
    setChosen(readLauncherPosition(browserStorage()));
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
    setDragging(true);
    setChosen(
      clampLauncher(
        { left: event.clientX - start.grab.left, top: event.clientY - start.grab.top },
        browserViewport(),
      ),
    );
  };

  const onPointerEnd = () => {
    if (press.current && moved.current && chosen) writeLauncherPosition(browserStorage(), chosen);
    press.current = null;
    setDragging(false);
  };

  const launcher = chosen && viewport ? clampLauncher(chosen, viewport) : null;
  const panel = launcher && viewport && viewport.width > FULL_SCREEN_WIDTH ? panelPosition(launcher, viewport) : null;

  return {
    launcher,
    panel,
    dragging,
    wasDragged: () => moved.current,
    handlers: { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd },
  };
}
