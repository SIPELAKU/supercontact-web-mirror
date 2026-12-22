// components/whatsapp-marketing/group-broadcasting/GroupBroadcastingTable.tsx
"use client";

import { AppButton } from '@/components/ui/app-button';
import { EmptyState } from '@/components/ui/empty-state';
import { SuperTable, MRT_ColumnDef, SuperTableState } from '@/components/ui/super-table';
import { GroupBroadcast } from '@/lib/types/whatsapp-marketing';
import { Box } from '@mui/material';
import { format } from 'date-fns';
import { Megaphone, Plus, Copy, Pencil, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { useT } from '@/lib/hooks/useT';
import { dateFnsLocale } from '@/lib/utils/dateFnsLocale';
import { dateLocale, formatText } from '@/lib/utils/language';

interface GroupBroadcastingTableProps {
  broadcasts: GroupBroadcast[];
  isLoading: boolean;
  isError?: boolean;
  onRetry?: () => void;
  totalCount: number;
  restartKey?: number;
  onStateChange: (state: SuperTableState) => void;
  onAdd: () => void;
  onEdit: (broadcast: GroupBroadcast) => void;
  onDuplicate: (ids: string[], clearSelection?: () => void) => void;
  /** Ids of a duplicate still in flight, for the spinner on their rows. */
  duplicatingIds: string[];
  onDeleteRequest: (broadcast: GroupBroadcast) => void;
  onBulkDeleteRequest: (ids: string[]) => void;
}

const GroupBroadcastingTable = ({
  broadcasts,
  isLoading,
  isError,
  onRetry,
  totalCount,
  restartKey,
  onStateChange,
  onAdd,
  onEdit,
  onDuplicate,
  duplicatingIds,
  onDeleteRequest,
  onBulkDeleteRequest,
}: GroupBroadcastingTableProps) => {
  const router = useRouter();
  const { t, language } = useT();
  const text = t.waGroups;

  const columns = useMemo<MRT_ColumnDef<GroupBroadcast>[]>(
    () => [
      {
        accessorKey: 'name',
        header: text.columns.name,
        Cell: ({ cell }) => (
          <span className="font-semibold text-gray-900">{cell.getValue<string>()}</span>
        ),
      },
      {
        accessorKey: 'recipient_count',
        header: text.columns.recipients,
        size: 120,
        // The guide's "number of recipients" step points at this number.
        Cell: ({ cell }) => (
          <span data-tour="group-count">{cell.getValue<number>()?.toLocaleString(dateLocale(language)) ?? 0}</span>
        ),
      },
      {
        accessorKey: 'created_at',
        header: text.columns.created,
        Cell: ({ cell }) => {
          const value = cell.getValue<string>();
          return (
            <span className="text-sm text-gray-600">
              {value ? format(new Date(value), 'dd MMM yyyy, HH:mm', { locale: dateFnsLocale(language) }) : '-'}
            </span>
          );
        },
      },
    ],
    [text, language]
  );

  return (
    <SuperTable<GroupBroadcast>
      entityLabel={text.entity}
      searchPlaceholder={text.searchPlaceholder}
      tableId="group-broadcasting-table"
      urlKey=""
      columns={columns}
      data={broadcasts}
      isLoading={isLoading}
      isError={isError}
      errorMessage={text.loadFailed}
      onRetry={onRetry}
      manualPagination={true}
      manualFiltering={true}
      manualSorting={true}
      rowCount={totalCount}
      restartKey={restartKey}
      onStateChange={onStateChange}
      primaryColumn={{
        accessorKey: 'name',
        href: (row) => `/whatsapp-marketing/group-broadcasting/${row.id}`,
      }}
      onRowClick={(row) => router.push(`/whatsapp-marketing/group-broadcasting/${row.id}`)}
      renderTopLeftToolbar={() => (
        <AppButton
          data-tour="group-add"
          variantStyle="primary"
          startIcon={<Plus className="w-4 h-4" />}
          onClick={onAdd}
        >
          {text.add}
        </AppButton>
      )}
      renderBulkActions={({ selectedRows, clearSelection }) => {
        const rows = selectedRows as GroupBroadcast[];
        return (
          <Box sx={{ display: 'flex', gap: 1 }}>
            <AppButton
              variantStyle="outline"
              color="primary"
              startIcon={<Copy className="w-4 h-4" />}
              onClick={() => onDuplicate(rows.map((b) => b.id), clearSelection)}
              disabled={duplicatingIds.length > 0}
            >
              {formatText(text.bulk.duplicate, { count: rows.length })}
            </AppButton>
            <AppButton
              variantStyle="danger"
              color="danger"
              startIcon={<Trash2 className="w-4 h-4" />}
              onClick={() => {
                // Parent owns the confirmation + delete; clear here so no
                // stale selection lingers over the refreshed list.
                onBulkDeleteRequest(rows.map((b) => b.id));
                clearSelection();
              }}
            >
              {formatText(text.bulk.delete, { count: rows.length })}
            </AppButton>
          </Box>
        );
      }}
      rowActions={[
        {
          id: 'duplicate',
          label: text.actions.duplicate,
          icon: <Copy size={16} />,
          isLoading: (row) => duplicatingIds.includes(row.id),
          onClick: (row) => onDuplicate([row.id]),
        },
        {
          id: 'edit',
          label: text.actions.edit,
          icon: <Pencil size={16} />,
          onClick: (row) => onEdit(row),
        },
        {
          id: 'delete',
          label: text.actions.delete,
          icon: <Trash2 size={16} />,
          destructive: true,
          onClick: (row) => onDeleteRequest(row),
        },
      ]}
      renderEmptyState={() => (
        <EmptyState
          icon={Megaphone}
          title={text.emptyTitle}
          description={text.emptyDescription}
          action={{ label: text.add, onClick: onAdd, icon: <Plus size={16} /> }}
        />
      )}
      features={{
          urlSync: true,
        // Search (group name) and sorting (name, recipients, created) are
        // done by GET /broadcast-groups over every group, not the loaded page.
        sorting: true,
        globalFilter: true,
        columnFilters: false,
        pagination: true,
        rowSelection: 'multi',
      }}
    />
  );
};

export default GroupBroadcastingTable;
