"use client";

// components/ui/linked-names.tsx
//
// The mailing lists of a subscriber, the groups of a recipient: the first two
// as chips that open their page, then "+3" with the other names on hover (or
// a tap on a phone). A click on them does not open the row's window.
// In a form ("field") every name shows, and opens in a new tab: what is typed
// in the form stays.

import { Fragment } from "react";
import Link from "next/link";
import { Chip, Tooltip } from "@mui/material";
import { firstItems, type NamedItem } from "@/lib/utils/namedItems";

/** How many names a cell shows before "+N". */
export const NAMES_SHOWN = 2;

interface LinkedNamesProps {
  items: readonly NamedItem[] | null | undefined;
  /** Where a name leads; null when the user may not open that page: the names are plain chips then. */
  href: ((id: string) => string) | null;
  variant?: "cell" | "field";
}

const keepRowClosed = (event: React.MouseEvent) => event.stopPropagation();

export function LinkedNames({ items, href, variant = "cell" }: LinkedNamesProps) {
  const list = items ?? [];
  if (list.length === 0) return <>-</>;
  const inField = variant === "field";
  const { shown, hidden } = firstItems(list, inField ? list.length : NAMES_SHOWN);
  const chipSx = { maxWidth: inField ? "100%" : 140, borderRadius: "8px" };

  return (
    <span className={inField ? "flex flex-wrap gap-1.5" : "flex min-w-0 items-center gap-1"}>
      {shown.map((item) => (
        <Fragment key={item.id}>
          {href ? (
            <Chip
              size="small"
              variant="outlined"
              label={item.name}
              component={Link}
              href={href(item.id)}
              {...(inField && { target: "_blank", rel: "noopener noreferrer" })}
              clickable
              onClick={keepRowClosed}
              sx={chipSx}
            />
          ) : (
            <Chip size="small" variant="outlined" label={item.name} sx={chipSx} />
          )}
        </Fragment>
      ))}
      {hidden.length > 0 && (
        <Tooltip
          enterTouchDelay={0}
          title={
            <span className="flex flex-col">
              {hidden.map((item) => (
                <span key={item.id}>{item.name}</span>
              ))}
            </span>
          }
        >
          <Chip size="small" label={`+${hidden.length}`} onClick={keepRowClosed} sx={{ borderRadius: "8px" }} />
        </Tooltip>
      )}
    </span>
  );
}
