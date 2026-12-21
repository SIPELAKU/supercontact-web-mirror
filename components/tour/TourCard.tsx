"use client";

import { forwardRef, useId, useLayoutEffect, useRef, useState } from "react";
import { useMediaQuery } from "@mui/material";
import { X } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import type { PageTourState } from "@/lib/hooks/usePageTour";
import { useT } from "@/lib/hooks/useT";
import type { TourStepText } from "@/lib/tours/types";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";

interface TourCardProps {
  tour: PageTourState;
  text: TourStepText;
  Preview?: React.ComponentType;
  isPhone: boolean;
  /** On a phone: how tall the card can be without covering the highlight. */
  room?: number;
  primaryRef: React.Ref<HTMLButtonElement>;
}

export const TourCard = forwardRef<HTMLDivElement, TourCardProps>(({ tour, text, Preview, isPhone, room, primaryRef }, ref) => {
  const { t } = useT();
  const id = useId();
  const { index, total } = tour;
  const isFirst = index === 0;
  const isLast = index === total - 1;
  // Beside the text the picture does not make the card taller, which matters
  // on a laptop. A narrow window has it under the text.
  const isWide = useMediaQuery("(min-width:820px)", { noSsr: true });
  const { column, below, belowHeight } = usePictureBelow(room);
  const picture = Preview && text.preview && (
    <Picture caption={text.preview} className={isWide ? "my-3 mr-3 max-h-[min(300px,42vh)] w-[336px] shrink-0" : "max-h-full"}>
      <Preview />
    </Picture>
  );

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-body`}
      className={cn(
        "relative flex w-full rounded-2xl bg-white shadow-[0_20px_50px_rgba(2,6,23,.35)] dark:ring-1 dark:ring-[#374151]",
        picture && isWide ? "w-[768px]" : "sm:w-[420px]",
      )}
    >
      <div ref={column} className="flex min-w-0 flex-1 flex-col p-5">
        <div className="flex items-center justify-between text-[13px] text-gray-500">
          <span>{formatText(t.tour.progress, { current: index + 1, total })}</span>
          <button
            type="button"
            onClick={() => tour.end("closed")}
            aria-label={t.tour.close}
            title={t.tour.close}
            className="-mr-2 -mt-1 flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5479EE]/50"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <div aria-live="polite">
          <h2 id={`${id}-title`} className="mt-1 text-lg font-bold leading-snug text-gray-900">
            {text.title}
          </h2>
          <p id={`${id}-body`} className="mt-1.5 text-[14.5px] leading-relaxed text-gray-600">
            {(isPhone && text.bodyPhone) || text.body}
          </p>
        </div>

        {!isWide && picture && (
          <div ref={below} className="flex shrink-0 flex-col overflow-hidden" style={{ maxHeight: belowHeight }}>
            <div className="h-3 shrink-0" />
            {picture}
          </div>
        )}

        <div className="mb-4 mt-auto flex gap-1 pt-4" aria-hidden>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={cn("h-1 flex-1 rounded-full", i <= index ? "bg-[#5479EE]" : "bg-gray-200")} />
          ))}
        </div>

        <div className="flex items-center justify-end gap-2 max-sm:flex-wrap">
          {/* On the last step it would mean the same as Finish. */}
          {!isLast && (
            <button
              type="button"
              onClick={() => tour.end("dismissed")}
              className="whitespace-nowrap rounded py-2 text-sm text-gray-500 underline underline-offset-[3px] transition-colors hover:text-gray-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5479EE]/50 max-sm:order-last max-sm:w-full sm:mr-auto"
            >
              {t.tour.dismiss}
            </button>
          )}
          {!isFirst && (
            <AppButton variantStyle="outline" color="gray" onClick={tour.back} className="max-sm:flex-1">
              {t.tour.back}
            </AppButton>
          )}
          <AppButton ref={primaryRef} onClick={tour.next} className="max-sm:flex-1">
            {isLast ? t.tour.finish : isFirst ? t.tour.start : t.tour.next}
          </AppButton>
        </div>
      </div>
      {isWide && picture}
    </div>
  );
});

TourCard.displayName = "TourCard";

const PICTURE_BELOW = { min: 100, max: 180 };

/**
 * The height for a picture under the text: what the text and the buttons leave
 * of `room`, or none when that is too little to see something.
 */
function usePictureBelow(room = Infinity) {
  const column = useRef<HTMLDivElement>(null);
  const below = useRef<HTMLDivElement>(null);
  const [belowHeight, setBelowHeight] = useState(PICTURE_BELOW.max);

  // After every render: each step has a text of its own.
  useLayoutEffect(() => {
    if (!column.current || !below.current) return;
    const left = room - (column.current.offsetHeight - below.current.offsetHeight);
    setBelowHeight(left < PICTURE_BELOW.min ? 0 : Math.min(left, PICTURE_BELOW.max));
  });

  return { column, below, belowHeight };
}

interface PictureProps {
  caption: string;
  className: string;
  children: React.ReactNode;
}

/** What a click opens. A long menu runs out of the frame at the bottom. */
const Picture = ({ caption, className, children }: PictureProps) => (
  <div
    role="img"
    aria-label={caption}
    className={cn(
      "pointer-events-none relative select-none overflow-hidden rounded-xl bg-[#E9EEFC] px-3 pb-4 pt-2.5 dark:bg-[#0B1120]",
      className,
    )}
  >
    <div className="mb-2 text-center text-xs font-medium text-gray-600">{caption}</div>
    <div className="flex justify-center gap-2">{children}</div>
    <div className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#E9EEFC] to-transparent dark:from-[#0B1120]" />
  </div>
);
