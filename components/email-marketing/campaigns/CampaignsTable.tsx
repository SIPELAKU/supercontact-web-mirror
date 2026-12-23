"use client";

import React, { useMemo } from "react";
import { Box, Chip, Tooltip } from "@mui/material";
import { SuperTable, MRT_ColumnDef, SuperTableState } from "@/components/ui/super-table";
import { Campaign } from "@/lib/types/email-marketing";
import { AppButton } from "@/components/ui/app-button";
import { format } from "date-fns";
import { EmptyState } from "@/components/ui/empty-state";
import { CircleStop, Copy, Mail, Pencil, Plus, RotateCw, Trash2 } from "lucide-react";
import {
  CAMPAIGN_STATUS_OPTIONS,
  campaignStatusChipColor,
  canDeleteCampaign,
  canEditCampaign,
  canResendCampaign,
  canStopCampaign,
} from "@/lib/constants/campaign-status";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText } from "@/lib/utils/language";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";

interface CampaignsTableProps {
  campaigns: Campaign[];
  isLoading: boolean;
  isFetching?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onAdd?: () => void;
  rowCount?: number;
  onStateChange?: (state: SuperTableState) => void;
  onExportRequest?: (params: any) => Promise<Campaign[]>;
  /** Bumped by the page when the status filter changes. */
  resetPageKey?: string | number;
  /** Bumped after a write: the lazy list starts over from batch 1. */
  restartKey?: number;
  /** Filter controls rendered inside the table toolbar, left of any actions. */
  renderFilters?: () => React.ReactNode;
  /** Active filter in words, e.g. "Draft" — used by the empty state. */
  activeFilterSummary?: string;
  /** Active search term — the empty state has to account for it too. */
  activeSearch?: string;
  /** Offered from the empty state when a filter matched nothing. */
  onClearFilters?: () => void;
  onEdit: (campaign: Campaign) => void;
  onDelete: (campaign: Campaign) => void;
  onView?: (campaign: Campaign) => void;
  onBulkDelete?: (campaigns: Campaign[], clearSelection: () => void) => void;
  onBulkDuplicate?: (campaigns: Campaign[], clearSelection: () => void) => void;
  isBulkDeleting?: boolean;
  isBulkDuplicating?: boolean;
  onDuplicate?: (campaign: Campaign) => void;
  onResend?: (campaign: Campaign) => void;
  onStop?: (campaign: Campaign) => void;
  resendingCampaignId?: string | null;
  stoppingCampaignId?: string | null;
}

const getStatusChip = (status: string, failureReason?: string | null) => {
  // Colour and label both come from the shared enum map. The old switch
  // matched 'in_queue' / 'queued' / 'sending' / 'canceled' / 'done' — none of
  // which the API ever returns — so In Queue, Processing and Stopped all fell
  // through to a plain grey chip.
  const chip = (
    <Chip data-tour="campaign-status" label={status} color={campaignStatusChipColor(status)} size="small" />
  );
  return failureReason ? (
    <Tooltip title={failureReason} arrow>
      <span>{chip}</span>
    </Tooltip>
  ) : (
    chip
  );
};

/** A campaign's number. The first row's four carry the guide's anchor (step `numbers`). */
const Count = ({ first, children }: { first: boolean; children: React.ReactNode }) => (
  <span data-tour={first ? "campaign-numbers" : undefined}>{children}</span>
);

// The rate in the reader's number format ("33.3%" / "33,3%"); "—" when
// nothing was delivered, which is no rate rather than a rate of zero.
const percent = (part: number, whole: number, locale: string) =>
  whole > 0
    ? `${((part / whole) * 100).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
    : "—";

export default function CampaignsTable({
  campaigns,
  isLoading,
  isFetching,
  isError,
  errorMessage,
  onRetry,
  onAdd,
  rowCount = 0,
  onStateChange,
  onExportRequest,
  resetPageKey,
  restartKey,
  renderFilters,
  activeFilterSummary,
  activeSearch,
  onClearFilters,
  onEdit,
  onDelete,
  onView,
  onBulkDelete,
  onBulkDuplicate,
  isBulkDeleting,
  isBulkDuplicating,
  onDuplicate,
  onResend,
  onStop,
  resendingCampaignId,
  stoppingCampaignId,
}: CampaignsTableProps) {
  const { t, language } = useT();
  const text = t.emailCampaigns;
  const locale = dateLocale(language);

  const columns = useMemo<MRT_ColumnDef<Campaign>[]>(
    () => [
      {
        id: "subject",
        accessorKey: "subject",
        header: text.columns.subject,
        Cell: ({ row }) => (
          <span
            className="font-medium text-gray-900 inline-block max-w-50 sm:max-w-75 truncate"
            title={row.original.subject}
          >
            {row.original.subject}
          </span>
        ),
      },
      {
        id: "status",
        accessorKey: "status",
        header: text.columns.status,
        // Filtering happens through the page's filter bar (which the API now
        // honours), not through a column filter.
        enableColumnFilter: false,
        Cell: ({ row }) => getStatusChip(row.original.status, row.original.failure_reason),
      },
      // Every column id below is a sort key the API honours (see
      // SORTABLE_COLUMNS / DERIVED_SORT_KEYS in campaign_repository.py).
      // Recipients is a stored column; Delivered / Opened / Open Rate are
      // aggregated from email_logs by the SAME timestamp-presence rule these
      // cells display, so the arrow can never sort by one number while the
      // column shows another. Campaigns with no delivery data sort to the
      // bottom in BOTH directions - they have no open rate, rather than one
      // of zero.
      {
        id: "total_target",
        accessorKey: "total_target",
        header: text.columns.recipients,
        size: 110,
        Cell: ({ row }) => <Count first={row.index === 0}>{(row.original.total_target ?? 0).toLocaleString(locale)}</Count>,
      },
      // The list response has carried delivered/opened/clicked/bounced on every
      // row all along; you previously had to open a modal per campaign to see
      // any of it, while the mailing-list detail tab showed the same numbers as
      // columns.
      // These three need an `accessorFn`, not just an `id`. TanStack ends
      // `getCanSort()` with `&& !!column.accessorFn` (table-core
      // RowSorting.js:178), so a column defined with id + Cell alone renders
      // no sort arrow however `enableSorting` is set. The value it returns is
      // also what the spreadsheet export writes, which is otherwise blank for
      // any column without an accessor.
      {
        id: "delivered",
        header: text.columns.delivered,
        accessorFn: (row) => row.stats?.delivered ?? 0,
        size: 110,
        Cell: ({ row }) => <Count first={row.index === 0}>{(row.original.stats?.delivered ?? 0).toLocaleString(locale)}</Count>,
      },
      {
        id: "opened",
        header: text.columns.opened,
        accessorFn: (row) => row.stats?.opened ?? 0,
        size: 100,
        Cell: ({ row }) => <Count first={row.index === 0}>{(row.original.stats?.opened ?? 0).toLocaleString(locale)}</Count>,
      },
      {
        id: "open_rate",
        header: text.columns.openRate,
        // A number, not "25.0%", so the exported column stays computable in a
        // spreadsheet. `null` when nothing was delivered: no rate, not zero.
        accessorFn: (row) => {
          const delivered = row.stats?.delivered ?? 0;
          if (!delivered) return null;
          return Number((((row.stats?.opened ?? 0) / delivered) * 100).toFixed(1));
        },
        size: 110,
        Cell: ({ row }) => (
          <Count first={row.index === 0}>
            {percent(row.original.stats?.opened ?? 0, row.original.stats?.delivered ?? 0, locale)}
          </Count>
        ),
      },
      {
        id: "sent_at",
        accessorKey: "sent_at",
        header: text.columns.sent,
        Cell: ({ row }) => (
          <span>
            {row.original.sent_at
              ? format(new Date(row.original.sent_at), "dd MMM yyyy, HH:mm", {
                  locale: dateFnsLocale(language),
                })
              : "-"}
          </span>
        ),
      },
      {
        id: "user_fullname",
        accessorKey: "user_fullname",
        header: text.columns.createdBy,
        // The author used to arrive via selectinload only, which is a separate
        // query and cannot be ordered on; the repository now joins users when
        // this key is requested, so the arrow is real.
        Cell: ({ row }) => <span>{row.original.user_fullname || text.notAvailable}</span>,
      },
    ],
    [text, language, locale]
  );

  return (
    <SuperTable<Campaign>
      tableId="campaigns-table"
      urlKey=""
      exportFileName="Campaigns"
      data={campaigns}
      columns={columns}
      rowCount={rowCount}
      getRowId={(row) => row.id}
      manualFiltering={true}
      manualPagination={true}
      manualSorting={true}
      isLoading={isLoading}
      isFetching={isFetching}
      isError={isError}
      errorMessage={errorMessage}
      onRetry={onRetry}
      // A filtered-to-zero table used to read as "you have no campaigns",
      // which is a different and much more alarming statement.
      //
      // Two things this has to get right. First, while a refetch is in flight
      // the rows on screen belong to the PREVIOUS query (keepPreviousData), so
      // pairing them with the new filter's name would state something false
      // like "No Stopped campaigns" about a set that was never queried. Say
      // nothing until the answer is in. Second, the search box filters this
      // list too, so clearing the status filter while a search is still active
      // must not fall through to "you have no campaigns".
      renderEmptyState={({ clearFilters, hasActiveFilters, hasSearch }) =>
        isFetching ? (
          <Box sx={{ py: 6, textAlign: "center", color: "text.secondary" }}>
            {text.loading}
          </Box>
        ) : hasActiveFilters || hasSearch ? (
          <EmptyState
            icon={Mail}
            title={
              activeFilterSummary && !hasSearch
                ? formatText(text.emptyStatusTitle, { status: activeFilterSummary })
                : text.emptyMatchTitle
            }
            description={
              activeSearch && activeFilterSummary
                ? formatText(text.emptySearchStatus, { search: activeSearch, status: activeFilterSummary })
                : activeSearch
                  ? formatText(text.emptySearch, { search: activeSearch })
                  : text.emptyFilter
            }
            // Clears SuperTable's own filter state, which is where the value
            // now lives - so the chip in the toolbar disappears with it.
            action={
              hasActiveFilters
                ? {
                    label: text.clearFilter,
                    onClick: () => {
                      clearFilters();
                      onClearFilters?.();
                    },
                  }
                : undefined
            }
          />
        ) : (
          <EmptyState
            icon={Mail}
            title={text.emptyTitle}
            description={text.emptyDescription}
            action={
              onAdd ? { label: text.add, onClick: onAdd, icon: <Plus size={16} /> } : undefined
            }
          />
        )
      }
      onStateChange={onStateChange}
      onExportRequest={onExportRequest}
      resetPageKey={resetPageKey}
      restartKey={restartKey}
      entityLabel={text.entity}
      searchPlaceholder={text.searchPlaceholder}
      // Declared here rather than passed in from the page: the options come
      // straight from the API's CampaignStatus enum, so they belong to the
      // table, and the value now rides SuperTable's own filter state instead
      // of a hand-managed `?status=` param the page had to keep in sync with
      // `?p=` by itself.
      filters={[
        {
          id: "status",
          label: text.statusFilter,
          type: "select",
          anyLabel: text.anyStatus,
          // The API's own values, shown as they come.
          options: CAMPAIGN_STATUS_OPTIONS.map((v) => ({ value: v, label: v })),
        },
      ]}
      renderBulkActions={({ selectedRows, clearSelection }) => (
        <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
          <AppButton
            variantStyle="outline"
            startIcon={<Copy size={16} />}
            disabled={isBulkDuplicating}
            onClick={() => onBulkDuplicate?.(selectedRows as Campaign[], clearSelection)}
          >
            {isBulkDuplicating
              ? text.bulk.duplicating
              : formatText(text.bulk.duplicate, { count: selectedRows.length.toLocaleString(locale) })}
          </AppButton>
          <AppButton
            variantStyle="danger"
            startIcon={<Trash2 size={16} />}
            disabled={isBulkDeleting}
            onClick={() => onBulkDelete?.(selectedRows as Campaign[], clearSelection)}
          >
            {isBulkDeleting
              ? text.bulk.deleting
              : formatText(text.bulk.delete, { count: selectedRows.length.toLocaleString(locale) })}
          </AppButton>
        </Box>
      )}
      // The subject is the way into the record - a real link, so middle-click
      // and Cmd-click work and the accessible name is the campaign's own
      // subject. That link replaces the old View icon entirely.
      primaryColumn={{
        accessorKey: "subject",
        href: (row) => `/email-marketing/campaigns/${row.id}`,
      }}
      onRowClick={(row) => onView?.(row)}
      rowActions={(campaign) => [
        {
          id: "stop",
          label: text.actions.stop,
          icon: <CircleStop size={16} />,
          hidden: () => !onStop || !canStopCampaign(campaign.status),
          isLoading: () => stoppingCampaignId === campaign.id,
          onClick: (row) => onStop?.(row),
        },
        {
          id: "resend",
          label: text.actions.resend,
          icon: <RotateCw size={16} />,
          hidden: () => !onResend || !canResendCampaign(campaign.status),
          isLoading: () => resendingCampaignId === campaign.id,
          onClick: (row) => onResend?.(row),
        },
        {
          id: "edit",
          label: text.actions.edit,
          icon: <Pencil size={16} />,
          // A string here becomes readable text under the label, instead of a
          // tooltip on a disabled button nobody can focus.
          disabled: (row) => (canEditCampaign(row.status) ? false : text.editBlocked),
          onClick: (row) => onEdit(row),
        },
        {
          id: "duplicate",
          label: text.actions.duplicate,
          icon: <Copy size={16} />,
          hidden: () => !onDuplicate,
          onClick: (row) => onDuplicate?.(row),
        },
        {
          id: "delete",
          label: text.actions.delete,
          icon: <Trash2 size={16} />,
          destructive: true,
          disabled: (row) => (canDeleteCampaign(row.status) ? false : text.deleteBlocked),
          onClick: (row) => onDelete(row),
        },
      ]}
      features={{
        pagination: true,
        globalFilter: true,
        columnFilters: false,
        sorting: true,
        urlSync: true,
        rowSelection: "multi",
        columnVisibility: true,
        export: { excel: true, csv: true },
        densityToggle: true,
        fullScreenToggle: true,
      }}
    />
  );
}
