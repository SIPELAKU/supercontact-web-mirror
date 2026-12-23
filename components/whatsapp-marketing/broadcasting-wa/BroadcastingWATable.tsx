"use client";

import React, { useMemo } from "react";
import { Box, Chip, Typography, Stack } from "@mui/material";
import { SuperTable, MRT_ColumnDef, SuperTableState } from "@/components/ui/super-table";
import { BROADCAST_STATUSES, BroadcastCampaign } from "@/lib/types/whatsapp-marketing";
import { format } from "date-fns";
import { EmptyState } from "@/components/ui/empty-state";
import { Copy, Eye, Megaphone, Pencil, Plus, Trash2 } from "lucide-react";
import { useT } from "@/lib/hooks/useT";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";
import { broadcastStatusChip } from "./broadcastStatus";

interface BroadcastingWATableProps {
  broadcasts: BroadcastCampaign[];
  isLoading: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onAdd?: () => void;
  rowCount?: number;
  restartKey?: number;
  onStateChange?: (state: SuperTableState) => void;
  onExportRequest?: (params: any) => Promise<BroadcastCampaign[]>;
  onEdit: (broadcast: BroadcastCampaign) => void;
  onDelete: (broadcast: BroadcastCampaign) => void;
  onView?: (broadcast: BroadcastCampaign) => void;
  onDuplicate?: (broadcast: BroadcastCampaign) => void;
  renderTopLeftToolbar?: () => React.ReactNode;
  renderBulkActions?: (params: { selectedRows: BroadcastCampaign[]; clearSelection: () => void }) => React.ReactNode;
}

export default function BroadcastingWATable({
  broadcasts,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onAdd,
  rowCount = 0,
  restartKey,
  onStateChange,
  onExportRequest,
  onEdit,
  onDelete,
  onView,
  onDuplicate,
  renderTopLeftToolbar,
  renderBulkActions,
}: BroadcastingWATableProps) {
  const { t, language } = useT();
  const text = t.waBroadcasts;
  const columns = useMemo<MRT_ColumnDef<BroadcastCampaign>[]>(() => [
    {
      id: "name",
      accessorKey: "name",
      header: text.columns.name,
      Cell: ({ row }) => (
        <Typography variant="body2" className="font-medium text-gray-900 truncate" sx={{ maxWidth: 200 }}>
          {row.original.name}
        </Typography>
      ),
    },
    {
      id: "status",
      accessorKey: "status",
      header: text.columns.status,
      // The guide's status step points at this chip, and its stats step at the numbers below.
      Cell: ({ row }) => (
        <Chip size="small" data-tour="broadcast-status" {...broadcastStatusChip(row.original.status, text.statuses)} />
      ),
    },
    {
      id: "stats",
      header: text.columns.stats,
      enableColumnFilter: false,
      enableSorting: false,
      Cell: ({ row }) => {
        const { sent, delivered, read, failed } = row.original.stats || { sent: 0, delivered: 0, read: 0, failed: 0 };
        return (
          <Stack data-tour="broadcast-stats" direction="row" spacing={1} sx={{ fontSize: '0.75rem' }}>
            <Box title={text.metrics.sent}><span className="text-gray-500">{text.statsShort.sent}</span> {sent}</Box>
            <Box title={text.metrics.delivered}><span className="text-blue-500">{text.statsShort.delivered}</span> {delivered}</Box>
            <Box title={text.metrics.read}><span className="text-green-500">{text.statsShort.read}</span> {read}</Box>
            <Box title={text.metrics.failed}><span className="text-red-500">{text.statsShort.failed}</span> {failed}</Box>
          </Stack>
        );
      },
    },
    {
      id: "total_target",
      accessorKey: "total_target",
      header: text.columns.target,
      enableColumnFilter: false,
      Cell: ({ cell }) => cell.getValue<number>(),
    },
    {
      id: "created_at",
      accessorKey: "created_at",
      header: text.columns.created,
      enableColumnFilter: false,
      Cell: ({ row }) => (
        <Typography variant="caption">
          {row.original.created_at
            ? format(new Date(row.original.created_at), "dd MMM yyyy, HH:mm", { locale: dateFnsLocale(language) })
            : "-"}
        </Typography>
      ),
    },
  ], [text, language]);

  return (
    <Box sx={{ width: "100%" }} className="super-table-container">
      <SuperTable<BroadcastCampaign>
        tableId="wa-broadcasts-table"
        data={broadcasts}
        columns={columns}
        rowCount={rowCount}
        restartKey={restartKey}
        manualFiltering={true}
        manualPagination={true}
        manualSorting={true}
        initialState={{ sorting: [{ id: "created_at", desc: true }] }}
        isLoading={isLoading}
        isError={isError}
        errorMessage={errorMessage}
        onRetry={onRetry}
        renderEmptyState={() => (
          <EmptyState
            icon={Megaphone}
            title={text.emptyTitle}
            description={text.emptyDescription}
            action={
              onAdd
                ? { label: text.create, onClick: onAdd, icon: <Plus size={16} /> }
                : undefined
            }
          />
        )}
        onStateChange={onStateChange}
        onExportRequest={onExportRequest}
        renderTopLeftToolbar={renderTopLeftToolbar}
        renderBulkActions={renderBulkActions}
        onRowClick={(row) => onView?.(row)}
        rowActions={[
          {
            id: "view",
            label: text.actions.view,
            icon: <Eye size={16} />,
            hidden: () => !onView,
            onClick: (row) => onView?.(row),
          },
          {
            id: "duplicate",
            label: text.actions.duplicate,
            icon: <Copy size={16} />,
            hidden: () => !onDuplicate,
            onClick: (row) => onDuplicate?.(row),
          },
          {
            id: "edit",
            label: text.actions.edit,
            icon: <Pencil size={16} />,
            disabled: (row) =>
              row.status.toLowerCase() === "draft"
                ? false
                : text.actions.editDraftOnly,
            onClick: (row) => onEdit(row),
          },
          {
            id: "delete",
            label: text.actions.delete,
            icon: <Trash2 size={16} />,
            destructive: true,
            disabled: (row) =>
              row.status.toLowerCase() === "draft"
                ? false
                : text.actions.deleteDraftOnly,
            onClick: (row) => onDelete(row),
          },
        ]}
        entityLabel={text.entity}
        searchPlaceholder={text.searchPlaceholder}
        filters={[
          {
            id: "status",
            label: text.columns.status,
            type: "select",
            // The API's own statuses; "Sending" is not one, so it matched nothing.
            // Shown raw, as before (not translated).
            options: BROADCAST_STATUSES.map((v) => ({
              value: v,
              label: v,
            })),
          },
        ]}
        features={{
          pagination: true,
          globalFilter: true,
          // (filters moved to the declarative `filters` prop)
          sorting: true,
          urlSync: true,
          rowSelection: 'multi',
          export: { excel: true, csv: true },
          densityToggle: true,
        }}
      />
    </Box>
  );
}
