"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Popper, Unstable_TrapFocus as TrapFocus, useMediaQuery, type PopperProps } from "@mui/material";
import type { PageTourState } from "@/lib/hooks/usePageTour";
import { measureTargets, sameBox, scrollToTargets, type Box } from "@/lib/tours/highlight";
import type { TourStep, TourStepText } from "@/lib/tours/types";
import { TourCard } from "./TourCard";

/** Between the card and the screen edge (bottom-3 or top-3) and between it and the highlight. */
const PHONE_GAPS = 12 + 8;

interface PageTourProps<Id extends string> {
  tour: PageTourState<Id>;
  text: Record<Id, TourStepText>;
  /** The pictures: what the highlighted button opens. */
  previews?: Partial<Record<Id, React.ComponentType>>;
}

/** The open guide: the page goes dark except what the step is about. */
export function PageTour<Id extends string>({ tour, text, previews }: PageTourProps<Id>) {
  if (!tour.step) return null;
  const { id } = tour.step;
  return createPortal(
    <Overlay tour={tour} step={tour.step} text={text[id]} Preview={previews?.[id]} />,
    document.body,
  );
}

interface OverlayProps {
  tour: PageTourState;
  step: TourStep;
  text: TourStepText;
  Preview?: React.ComponentType;
}

const Overlay = ({ tour, step, text, Preview }: OverlayProps) => {
  const isPhone = useMediaQuery("(max-width:639.95px)", { noSsr: true });
  const box = useHighlight(step, isPhone);
  const primary = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  useTourKeys(tour);

  // The card is drawn again when it goes from the middle to beside something,
  // which drops the focus.
  const inMiddle = !box;
  useEffect(() => {
    if (!card.current?.contains(document.activeElement)) primary.current?.focus({ preventScroll: true });
  }, [step, isPhone, inMiddle]);

  // On a phone the card lies over the bottom of the page, or over the top when
  // a short page cannot scroll the highlight up and leaves it low.
  const below = isPhone && box ? window.innerHeight - (box.y + box.height) - PHONE_GAPS : undefined;
  const above = isPhone && box ? box.y - PHONE_GAPS : undefined;
  const onTop = below !== undefined && above !== undefined && above > below;
  const room = onTop ? above : below;
  const content = (
    <TourCard ref={card} tour={tour} text={text} Preview={Preview} isPhone={isPhone} room={room} primaryRef={primary} />
  );

  return (
    <TrapFocus open disableAutoFocus disableRestoreFocus>
      {/* Covers the page, so nothing under it can be clicked. Above the
          sidebar and the assistant (z-40 to z-50). */}
      <div tabIndex={-1} className="fixed inset-0 z-[1300] outline-none">
        {box ? (
          <div
            aria-hidden
            className="absolute rounded-xl outline outline-[3px] outline-[#5479EE] shadow-[0_0_0_9999px_rgba(15,23,42,.58)] dark:outline-[#8FA4F3] dark:shadow-[0_0_0_9999px_rgba(2,6,16,.72)]"
            style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
          />
        ) : (
          <div aria-hidden className="absolute inset-0 bg-[rgba(15,23,42,.58)] dark:bg-[rgba(2,6,16,.72)]" />
        )}

        {isPhone ? (
          <div className={`absolute inset-x-3 ${onTop ? "top-3" : "bottom-3"}`}>{content}</div>
        ) : box ? (
          <Beside box={box} placement={step.placement ?? "bottom"}>
            {content}
          </Beside>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-6">{content}</div>
        )}
      </div>
    </TrapFocus>
  );
};

/** Follows the step's elements while the page scrolls, resizes or reloads. */
function useHighlight(step: TourStep, isPhone: boolean): Box | null {
  const [box, setBox] = useState<Box | null>(null);

  useLayoutEffect(() => {
    const restore = scrollToTargets(step, isPhone);
    let frame = 0;
    const follow = () => {
      const next = measureTargets(step);
      setBox((current) => (sameBox(current, next) ? current : next));
      frame = requestAnimationFrame(follow);
    };
    follow();
    return () => {
      cancelAnimationFrame(frame);
      restore();
    };
  }, [step, isPhone]);

  return box;
}

/** Esc closes, the arrows move, and the page's own shortcuts ("/") wait. */
function useTourKeys(tour: PageTourState) {
  const latest = useRef(tour);
  latest.current = tour;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const { index, total, next, back, end } = latest.current;
      // Tab, Enter and Space work the buttons of the card.
      if (["Tab", "Enter", " "].includes(event.key)) return;
      event.stopPropagation();
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.key === "Escape") end("closed");
      if (event.key === "ArrowRight" && index < total - 1) next();
      if (event.key === "ArrowLeft") back();
    };
    // Capture: before the page's listeners on window.
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);
}

interface BesideProps {
  box: Box;
  placement: NonNullable<TourStep["placement"]>;
  children: React.ReactNode;
}

/** Puts the card next to the highlight, with an arrow, wherever it fits. */
const Beside = ({ box, placement, children }: BesideProps) => {
  const [arrow, setArrow] = useState<HTMLElement | null>(null);
  const instance = useRef<{ update: () => void } | null>(null);
  const latest = useRef(box);
  latest.current = box;

  const anchor = useMemo(
    () => ({
      getBoundingClientRect: () => {
        const { x, y, width, height } = latest.current;
        return new DOMRect(x, y, width, height);
      },
    }),
    [],
  );

  useEffect(() => {
    instance.current?.update();
  }, [box]);

  return (
    <Popper
      open
      disablePortal
      anchorEl={anchor}
      placement={placement}
      popperRef={instance as PopperProps["popperRef"]}
      modifiers={[
        { name: "offset", options: { offset: [0, 16] } },
        { name: "preventOverflow", options: { padding: 12, altAxis: true } },
        // altAxis: near the window's edge the card slides along instead.
        { name: "flip", options: { padding: 12, altAxis: false, fallbackPlacements: ["bottom", "top", "right", "left"] } },
        { name: "arrow", options: { element: arrow, padding: 20 } },
      ]}
      sx={ARROW_SIDE}
    >
      <span ref={setArrow} data-arrow aria-hidden className="h-4 w-4">
        <span className="block h-4 w-4 rotate-45 rounded-[3px] bg-white" />
      </span>
      {children}
    </Popper>
  );
};

const ARROW_SIDE = {
  "& > [data-arrow]": { position: "absolute" },
  '&[data-popper-placement^="bottom"] > [data-arrow]': { top: -7 },
  '&[data-popper-placement^="top"] > [data-arrow]': { bottom: -7 },
  '&[data-popper-placement^="right"] > [data-arrow]': { left: -7 },
  '&[data-popper-placement^="left"] > [data-arrow]': { right: -7 },
};
