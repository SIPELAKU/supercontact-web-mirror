"use client";

// components/ui/linked-names.tsx
//
// The mailing lists of a subscriber, the groups of a recipient: the first two
// as chips that open their page, then "+3" with the other names on hover (or
// a tap on a phone). A click on them does not open the row's window.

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
}

const keepRowClosed = (event: React.MouseEvent) => event.stopPropagation();

export function LinkedNames({ items, href }: LinkedNamesProps) {
  const list = items ?? [];
  if (list.length === 0) return <>-</>;
  const { shown, hidden } = firstItems(list, NAMES_SHOWN);

  return (
    <span className="flex min-w-0 items-center gap-1">
      {shown.map((item) => (
        <Fragment key={item.id}>
          {href ? (
            <Chip
              size="small"
              variant="outlined"
              label={item.name}
              component={Link}
              href={href(item.id)}
              clickable
              onClick={keepRowClosed}
              sx={{ maxWidth: 140, borderRadius: "8px" }}
            />
          ) : (
            <Chip size="small" variant="outlined" label={item.name} sx={{ maxWidth: 140, borderRadius: "8px" }} />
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
