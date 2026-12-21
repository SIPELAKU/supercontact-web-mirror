"use client";

import { forwardRef } from "react";
import { BookOpen } from "lucide-react";
import { useT } from "@/lib/hooks/useT";

/** Opens the page's guide again. Sits beside the page title. */
export const TourButton = forwardRef<HTMLButtonElement, { onClick: () => void; disabled?: boolean }>(
  ({ onClick, disabled }, ref) => {
    const { t } = useT();
    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="inline-flex h-[30px] shrink-0 items-center gap-1.5 rounded-full border border-[#C7D5F8] bg-[#EEF2FF] px-3 text-[13px] font-semibold text-[#3E63D8] transition-colors hover:bg-[#DDE4FC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#5479EE]/50 disabled:cursor-default"
      >
        <BookOpen size={15} aria-hidden />
        {t.tour.button}
      </button>
    );
  },
);

TourButton.displayName = "TourButton";
