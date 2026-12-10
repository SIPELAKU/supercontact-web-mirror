"use client";

// components/ui/super-table/components/TableFooter.tsx
//
// What sits under a lazy table instead of page numbers.
//
// An infinite list that shows nothing but rows is disorienting: you cannot
// tell how far in you are, whether more is coming, or whether the thing simply
// ended. So the footer always answers three questions -
//   how much am I looking at   ("Menampilkan 240 dari 12.431 kontak")
//   is there more              (the button, or "Semua … sudah dimuat")
//   how big is a batch         (the Rows menu)
//
// The button is not decoration next to the scroll-triggered auto-load.
// Scrolling is invisible to a keyboard user and to anyone using a screen
// reader, who has no scroll position to speak of; the button is how they reach
// row 241. It is also the manual path once `autoLoadLimit` trips the brake.

import * as React from "react";
import {
  Box,
  CircularProgress,
  ListItemText,
  Menu,
  MenuItem,
  Typography,
} from "@mui/material";
import { ChevronDown } from "lucide-react";

import { AppButton } from "@/components/ui/app-button";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";

interface TableFooterProps {
  loadedCount: number;
  /** Total matching the current query. `undefined` when the server won't say. */
  totalCount?: number;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  pageSize: number;
  pageSizeOptions: number[];
  onPageSizeChange: (size: number) => void;
  /** Plural noun for the rows: "kontak", "tiket". */
  entityLabel: string;
  /** Auto-load is paused by the safety brake; say so rather than looking stuck. */
  autoLoadPaused: boolean;
}

const nf = new Intl.NumberFormat("id-ID");

export function TableFooter({
  loadedCount,
  totalCount,
  hasMore,
  isLoadingMore,
  onLoadMore,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  entityLabel,
  autoLoadPaused,
}: TableFooterProps) {
  const [sizeAnchor, setSizeAnchor] = React.useState<HTMLElement | null>(null);
  const { t, language } = useT();
  const text = t.table.footer;
  // Pages name their rows in Indonesian ("kontak"), so English says "rows".
  const entity = language === "id" ? entityLabel : t.table.rows;

  const summary =
    typeof totalCount === "number" && totalCount > loadedCount
      ? formatText(text.showing, { loaded: nf.format(loadedCount), total: nf.format(totalCount), entity })
      : formatText(text.count, { count: nf.format(loadedCount), entity });

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 1.5,
        width: "100%",
      }}
    >
      <Typography
        variant="body2"
        color="text.secondary"
        // Politely announced: a screen-reader user gets told the list grew
        // without being yanked out of wherever they are reading.
        aria-live="polite"
        sx={{ fontVariantNumeric: "tabular-nums" }}
      >
        {summary}
      </Typography>

      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        {hasMore ? (
          <AppButton
            variantStyle="outline"
            color="gray"
            onClick={onLoadMore}
            disabled={isLoadingMore}
            startIcon={
              isLoadingMore ? (
                <CircularProgress size={14} color="inherit" />
              ) : undefined
            }
          >
            {isLoadingMore
              ? text.loading
              : autoLoadPaused
                ? formatText(text.loadNext, { count: nf.format(pageSize) })
                : text.loadMore}
          </AppButton>
        ) : (
          loadedCount > 0 && (
            <Typography variant="caption" color="text.disabled">
              {formatText(text.allLoaded, { entity })}
            </Typography>
          )
        )}

        {/* A menu with one choice is no choice: a table that fixes its batch
            size (features.pageSizeOptions with a single entry) gets no menu. */}
        {pageSizeOptions.length > 1 && (
          <>
            <AppButton
              variantStyle="text"
              color="gray"
              endIcon={<ChevronDown size={14} />}
              onClick={(e) => setSizeAnchor(e.currentTarget)}
              aria-haspopup="menu"
              aria-expanded={Boolean(sizeAnchor)}
              aria-label={formatText(text.rowsPerLoad, { count: pageSize })}
              sx={{ flexShrink: 0 }}
            >
              <span className="hidden sm:inline">{text.rows}&nbsp;</span>
              {pageSize}
            </AppButton>
            <Menu
              anchorEl={sizeAnchor}
              open={Boolean(sizeAnchor)}
              onClose={() => setSizeAnchor(null)}
              slotProps={{ paper: { sx: { borderRadius: 2 } } }}
            >
              {pageSizeOptions.map((size) => (
                <MenuItem
                  key={size}
                  dense
                  selected={size === pageSize}
                  onClick={() => {
                    onPageSizeChange(size);
                    setSizeAnchor(null);
                  }}
                >
                  <ListItemText primary={formatText(text.perLoad, { count: size })} />
                </MenuItem>
              ))}
            </Menu>
          </>
        )}
      </Box>
    </Box>
  );
}
