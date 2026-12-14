"use client";

import { cn } from "@/lib/utils";
import { useT } from "@/lib/hooks/useT";
import { pluralText } from "@/lib/utils/language";
import type { KbArticleStatus } from "@/lib/types/knowledge";

const STYLES: Record<KbArticleStatus, string> = {
  draft: "bg-gray-100 text-gray-600",
  published: "bg-emerald-100 text-emerald-700",
  archived: "bg-amber-100 text-amber-700",
};


/** Beside the status in the article list: a draft with nothing left to fill
 *  is ready to publish; an article with placeholders left says how many. */
export function KbReadinessTag({
  readiness,
  onFill,
}: {
  readiness: "ready" | number | null;
  /** Makes the "N placeholders left" tag a button that opens the fill dialog. */
  onFill?: () => void;
}) {
  const { t, language } = useT();
  const text = t.knowledge.readiness;
  if (readiness === null) return null;
  const ready = readiness === "ready";
  const className = cn(
    "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
    ready ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
  );
  const label = ready ? text.ready : pluralText(text.left, readiness, language);
  if (!ready && onFill) {
    return (
      <button
        type="button"
        onClick={(e) => {
          // The row itself opens the editor; this opens the dialog instead.
          e.stopPropagation();
          onFill();
        }}
        className={cn(className, "cursor-pointer hover:bg-amber-100")}
        title={text.fillHere}
      >
        {label}
      </button>
    );
  }
  return (
    <span
      className={className}
      title={ready ? text.readyHint : text.leftHint}
    >
      {label}
    </span>
  );
}

export function KbStatusBadge({ status, className }: { status: KbArticleStatus; className?: string }) {
  const { t } = useT();
  const labels: Record<string, string> = t.knowledge.statuses;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        STYLES[status] ?? STYLES.draft,
        className
      )}
    >
      {Object.prototype.hasOwnProperty.call(labels, status) ? labels[status] : status}
    </span>
  );
}
