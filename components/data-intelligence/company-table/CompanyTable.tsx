"use client";

import React, { useMemo } from "react";
import { Box, Chip, SxProps, Theme } from "@mui/material";
import { pastelChipSx } from "@/lib/constants/theme";
import { Building2 } from "lucide-react";
import {
  SuperTable,
  MRT_ColumnDef,
  SuperTableState,
  SuperTableRowAction,
} from "@/components/ui/super-table";
import { CompanyIntelligenceItem } from "@/lib/types/company-intelligence";
import { INDUSTRY_OPTIONS, LOCATION_OPTIONS } from "@/lib/data/company-intelligence-options";
import { sourceGroup } from "@/lib/data/source-groups";
import { EmptyState } from "@/components/ui/empty-state";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, valueLabel } from "@/lib/utils/language";

// ── Chip Styling ──────────────────────────────────────────

const BASE_CHIP_STYLE: SxProps<Theme> = {
  fontSize: "12px",
  padding: "0px 8px",
  borderRadius: "9999px",
  fontWeight: 500,
  minWidth: "80px",
  justifyContent: "center",
};

type ChipColors = { backgroundColor: string; color: string };

const getDynamicChipStyle = (label: string): SxProps<Theme> => {
  if (!label) return BASE_CHIP_STYLE;

  const colors: ChipColors[] = [
    { backgroundColor: "#E8E4FF", color: "#6A5BF7" },
    { backgroundColor: "#FFE0E0", color: "#D94B4B" },
    { backgroundColor: "#FFF3D1", color: "#D0941F" },
    { backgroundColor: "#E2F8E8", color: "#1D8F4E" },
    { backgroundColor: "#DDF7FF", color: "#1C93B8" },
    { backgroundColor: "#FCE7F3", color: "#DB2777" },
    { backgroundColor: "#E0F2FE", color: "#0284C7" },
  ];

  // Known statuses and confidence tiers (matching ConfidenceBadge's colors);
  // any other label gets a colour from its hash. Pastel in light mode, a
  // faint tile with lighter text in dark mode.
  const known: Record<string, ChipColors> = {
    success: { backgroundColor: "#E6F4EA", color: "#1E8E3E" },
    failed: { backgroundColor: "#FCE8E6", color: "#C5221F" },
    enriching: { backgroundColor: "#FFF7E0", color: "#D97706" },
    verified: { backgroundColor: "#E2F8E8", color: "#1D8F4E" },
    "high confidence": { backgroundColor: "#DDF7FF", color: "#1C93B8" },
    "medium confidence": { backgroundColor: "#FFF3D1", color: "#D0941F" },
    "low confidence": { backgroundColor: "#F3F4F6", color: "#6B7280" },
    "manually added": { backgroundColor: "#E8E4FF", color: "#6A5BF7" },
  };
  const special = known[label.toLowerCase()];
  if (special) return { ...BASE_CHIP_STYLE, ...pastelChipSx(special) };

  let hash = 0;
  for (let i = 0; i < label.length; i++) {
    hash = label.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % colors.length;

  return { ...BASE_CHIP_STYLE, ...pastelChipSx(colors[index]) };
};

// The key of each tier's colour above; the text on the chip comes from the
// dictionary, so a language switch keeps the colour.
const CONFIDENCE_TIER_LABELS: Record<string, string> = {
  verified: "Verified",
  high: "High Confidence",
  medium: "Medium Confidence",
  low: "Low Confidence",
  manual: "Manually Added",
};

// ── Props ─────────────────────────────────────────────────

interface CompanyTableProps {
  companies: CompanyIntelligenceItem[];
  isLoading: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  emptyStateTitle?: string;
  emptyStateDescription?: string;
  emptyStateAction?: { label: string; onClick: () => void; icon?: React.ReactNode };
  rowCount?: number;
  onStateChange?: (state: SuperTableState) => void;
  onExportRequest?: (params: any) => Promise<CompanyIntelligenceItem[]>;
  onRowClick?: (row: CompanyIntelligenceItem) => void;
  renderTopLeftToolbar?: () => React.ReactNode;
  /** Distinct per table instance so SuperTable's urlSync/savedFilters
   * (namespaced "{tableId}_*") don't collide when Discover/Saved/Lists
   * each render their own CompanyTable within the same workspace page. */
  tableId?: string;
  /** Row actions as DATA - callers decide what "acting on a row" means here
   * (Save to CRM on Discover, Delete on Saved, Remove on a list) rather than
   * this component assuming Delete. Preferred over `renderRowActions`:
   * SuperTable renders these as one kebab on desktop and a labelled bottom
   * sheet on a phone. */
  rowActions?:
    | SuperTableRowAction<CompanyIntelligenceItem>[]
    | ((row: CompanyIntelligenceItem) => SuperTableRowAction<CompanyIntelligenceItem>[]);
  /** Escape hatch for callers that still need raw JSX in the actions column.
   * Ignored when `rowActions` is given. Kept because it is this component's
   * public API; SuperTable's own slot wraps it in `data-st-no-row-click`, so
   * a caller still does not need `stopPropagation`. */
  renderRowActions?: (row: CompanyIntelligenceItem) => React.ReactNode;
  /** Passed straight through to SuperTable - same reasoning as
   * renderRowActions, generalized for bulk/selected-rows actions. */
  renderBulkActions?: (params: {
    selectedRows: CompanyIntelligenceItem[];
    clearSelection: () => void;
  }) => React.ReactNode;
  /** The Companies workspace (D2) drives Industry/Location filtering from
   * its own left-side facet rail, not SuperTable's per-column filter
   * popovers - set false there so the two filter UIs don't coexist. */
  enableColumnFilters?: boolean;
  /** 'none' hides the selection checkboxes/bulk-actions bar entirely -
   * used on the Lists tab, which has no bulk action to select rows for. */
  rowSelection?: "none" | "single" | "multi";
  /** Passed straight through to SuperTable: when this key changes, the
   * page index resets to 0. Callers whose filters live OUTSIDE the table
   * (the workspace facet rail) must pass their filter state here, or
   * narrowing a filter while sitting on page >= 2 requests a page the
   * filtered set no longer has and renders a bogus empty state. */
  resetPageKey?: string | number;
  /** Columns (by id) the caller sends to the API as its sort. The table's
   * sorting is manual, so any other column offers no sort: clicking it would
   * change nothing. Default none. */
  sortableColumns?: readonly string[];
}

const NO_SORT: readonly string[] = [];

/** Only the columns the caller sorts through the API offer a sort. */
export function withSorting(
  sortable: readonly string[],
  defs: MRT_ColumnDef<CompanyIntelligenceItem>[],
): MRT_ColumnDef<CompanyIntelligenceItem>[] {
  return defs.map((def) => ({ ...def, enableSorting: sortable.includes(String(def.id ?? def.accessorKey)) }));
}

// ── Component ─────────────────────────────────────────────

export default function CompanyTable({
  companies,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  emptyStateTitle,
  emptyStateDescription,
  emptyStateAction,
  rowCount = 0,
  onStateChange,
  onExportRequest,
  onRowClick,
  renderTopLeftToolbar,
  tableId = "companies-table",
  rowActions,
  renderRowActions,
  renderBulkActions,
  enableColumnFilters = true,
  rowSelection = "multi",
  resetPageKey,
  sortableColumns = NO_SORT,
}: CompanyTableProps) {
  const { t, language } = useT();
  const text = t.companies.table;
  const { confidence, sources } = t.dataIntelligence;
  const locale = dateLocale(language);

  const columns = useMemo<MRT_ColumnDef<CompanyIntelligenceItem>[]>(
    () => withSorting(sortableColumns, [
      {
        accessorKey: "name",
        header: text.name,
        size: 260,
        enableColumnFilter: false,
        Cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EEF2FD] text-sm font-semibold text-[#6A5BF7]">
              {row.original.name.charAt(0)}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold">{row.original.name}</span>
              <span className="text-xs text-gray-500">
                {row.original.domain || row.original.ticker || "-"}
              </span>
            </div>
          </div>
        ),
      },
      {
        accessorKey: "industry",
        header: text.industry,
        size: 170,
        enableColumnFilter: enableColumnFilters,
        filterVariant: "multi-select",
        filterSelectOptions: INDUSTRY_OPTIONS,
        Cell: ({ row }) => (
          <Chip
            label={row.original.industry || text.notAvailable}
            sx={getDynamicChipStyle(row.original.industry || "N/A")}
          />
        ),
      },
      {
        accessorKey: "location",
        header: text.location,
        size: 160,
        enableColumnFilter: enableColumnFilters,
        filterVariant: "multi-select",
        filterSelectOptions: LOCATION_OPTIONS,
        Cell: ({ row }) => <>{row.original.location || text.notAvailable}</>,
      },
      {
        accessorKey: "employee_count",
        header: text.employees,
        size: 120,
        enableColumnFilter: false,
        Cell: ({ row }) => {
          const val = row.original.employee_count;
          return (
            <>
              {typeof val === "string"
                ? val
                : val?.toLocaleString(locale) || "-"}
            </>
          );
        },
      },
      {
        id: "status",
        accessorFn: (row) => row.status || row.financial_status || "N/A",
        header: text.status,
        size: 140,
        filterVariant: "select",
        filterSelectOptions: [
          { value: "success", label: text.statuses.success },
          { value: "failed", label: text.statuses.failed },
          { value: "enriching", label: text.statuses.enriching },
        ],
        Cell: ({ row }) => {
          const status = row.original.status || row.original.financial_status;
          return <Chip label={status || text.notAvailable} sx={getDynamicChipStyle(status || "N/A")} />;
        },
      },
      {
        id: "confidence_tier",
        accessorFn: (row) => row.confidence_tier || "",
        header: text.confidence,
        size: 130,
        enableColumnFilter: false,
        Cell: ({ row }) => {
          const tier = row.original.confidence_tier;
          if (!tier || !CONFIDENCE_TIER_LABELS[tier]) return <>-</>;
          // The page guide explains the tiers here.
          return (
            <span data-tour="company-confidence">
              <Chip label={valueLabel(confidence, tier)} sx={getDynamicChipStyle(CONFIDENCE_TIER_LABELS[tier])} />
            </span>
          );
        },
      },
      {
        id: "source",
        accessorFn: (row) => row.source || "",
        header: text.source,
        enableColumnFilter: false,
        size: 110,
        // Icon + short group label; the raw provider identifier (which can be
        // "" on Lists rows or a legacy value) only appears in the tooltip.
        Cell: ({ row }) => {
          const raw = row.original.source || "";
          const group = sourceGroup(raw);
          const Icon = group.icon;
          const label = valueLabel(sources, group.label);
          return (
            <span
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-gray-600"
              title={raw || label}
            >
              <Icon size={14} className="shrink-0 text-gray-400" />
              {label}
            </span>
          );
        },
      },
    ]),
    [enableColumnFilters, text, confidence, sources, locale, sortableColumns]
  );

  return (
    <Box sx={{ width: "100%", overflowX: "auto" }} className="super-table-container">
      <SuperTable<CompanyIntelligenceItem>
        entityLabel={text.entity}
        searchPlaceholder={text.search}
        tableId={tableId}
        data={companies}
        columns={columns}
        rowCount={rowCount}
        manualFiltering={true}
        manualPagination={true}
        manualSorting={true}
        isLoading={isLoading}
        isError={isError}
        errorMessage={errorMessage ?? text.loadFailed}
        onRetry={onRetry}
        renderEmptyState={() => (
          <EmptyState
            icon={Building2}
            title={emptyStateTitle ?? text.emptyTitle}
            description={emptyStateDescription ?? text.emptyDescription}
            action={emptyStateAction}
          />
        )}
        onStateChange={onStateChange}
        onExportRequest={onExportRequest}
        onRowClick={onRowClick ? (row) => onRowClick(row) : undefined}
        rowActions={rowActions}
        renderRowActions={
          renderRowActions ? ({ row }) => renderRowActions(row.original) : undefined
        }
        renderTopLeftToolbar={renderTopLeftToolbar}
        renderBulkActions={renderBulkActions}
        resetPageKey={resetPageKey}
        initialState={{
          columnFilters: [],
        }}
        features={{
          // Every column here carries an explicit `size`, which virtualization
          // requires: it forces MRT into `layoutMode: 'grid'`, where widths come
          // from the column def instead of the browser's natural table layout.
          virtualize: true,
          pagination: true,
          globalFilter: true,
          columnFilters: enableColumnFilters,
          sorting: true,
          urlSync: true,
          rowSelection,
          export: { excel: true, csv: true },
          densityToggle: true,
          fullScreenToggle: true,
          facetedValues: false,
        }}
      />
    </Box>
  );
}
