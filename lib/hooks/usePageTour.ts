"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isFeatureHidden } from "@/lib/config/featureFlags";
import { useT } from "@/lib/hooks/useT";
import { notify } from "@/lib/notifications";
import { findTargets, isPageBusy, visibleSteps } from "@/lib/tours/highlight";
import type { TourDefinition, TourStep } from "@/lib/tours/types";
import { usePageTourStatus } from "./usePageTourStatus";

/** How often to look whether the page is free for the guide to open. */
const OPEN_CHECK_MS = 500;

export type TourEnd = "closed" | "completed" | "dismissed";

export interface PageTourState<Id extends string = string> {
  enabled: boolean;
  /** null: the guide is closed. */
  step: TourStep<Id> | null;
  index: number;
  total: number;
  /** For the Guide button, which gets the focus back when the guide closes. */
  buttonRef: React.RefObject<HTMLButtonElement>;
  start: () => void;
  next: () => void;
  back: () => void;
  end: (how: TourEnd) => void;
}

interface PageTourOptions {
  /** The page has its data, so there is something to point at. */
  ready: boolean;
  /**
   * Puts the page in the state its steps are written for, such as the table
   * view of a page that also has a board. Returns true when it changed
   * something: the steps are then looked up once the page has drawn it.
   */
  prepare?: () => boolean;
}

/**
 * The step-by-step guide of one page.
 *
 * It opens by itself for who has not seen it (lib/tours/rules.ts), as soon as
 * `ready` is true. The Guide button opens it any time, which does not count as
 * shown.
 */
export function usePageTour<Id extends string>(
  tour: TourDefinition<Id>,
  { ready, prepare }: PageTourOptions,
): PageTourState<Id> {
  const { t } = useT();
  const enabled = !isFeatureHidden("pageTour");
  const { steps } = tour;
  const { autoShow, record } = usePageTourStatus(tour, enabled);
  const latestRecord = useRef(record);
  latestRecord.current = record;
  const latestPrepare = useRef(prepare);
  latestPrepare.current = prepare;
  const [waiting, setWaiting] = useState(enabled);
  const [shown, setShown] = useState<TourStep<Id>[]>([]);
  const [index, setIndex] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const start = useCallback(() => {
    setWaiting(false);
    const open = () => {
      setShown(visibleSteps(steps, (step) => findTargets(step).length > 0));
      setIndex(0);
    };
    // Two frames: React draws the change before the first, the browser lays it out before the second.
    if (latestPrepare.current?.()) requestAnimationFrame(() => requestAnimationFrame(open));
    else open();
  }, [steps]);

  useEffect(() => {
    if (!waiting || !ready || autoShow === undefined) return;
    // Decided once per visit, so it cannot open later in the middle of work.
    if (!autoShow) {
      setWaiting(false);
      return;
    }
    const timer = window.setInterval(() => {
      if (isPageBusy()) return;
      start();
      latestRecord.current("shown");
    }, OPEN_CHECK_MS);
    return () => window.clearInterval(timer);
  }, [waiting, ready, autoShow, start]);

  // Once it is really gone: while open, the guide keeps the focus to itself.
  const isOpen = shown.length > 0;
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !isOpen) buttonRef.current?.focus({ preventScroll: true });
    wasOpen.current = isOpen;
  }, [isOpen]);

  const end = (how: TourEnd) => {
    setShown([]);
    if (how !== "closed") record(how);
    if (how === "completed") notify.success(t.tour.finished, { description: t.tour.reopenHint });
    if (how === "dismissed") notify.success(t.tour.dismissed, { description: t.tour.reopenHint });
  };

  return {
    enabled,
    step: shown[index] ?? null,
    index,
    total: shown.length,
    buttonRef,
    start,
    next: () => (index < shown.length - 1 ? setIndex(index + 1) : end("completed")),
    back: () => setIndex(Math.max(0, index - 1)),
    end,
  };
}
