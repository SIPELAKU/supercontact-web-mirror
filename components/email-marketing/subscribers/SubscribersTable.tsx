// components/email-marketing/subscribers/SubscribersTable.tsx
"use client";

import { useMemo, useState } from 'react';
import { Chip, Stack, Tooltip } from '@mui/material';
import { Copy, MailPlus, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { SaveAsModal } from "@/components/modal/SaveAsModal";
import { EmptyState } from '@/components/ui/empty-state';

import { SuperTable } from '@/components/ui/super-table';
import type { MRT_ColumnDef } from '@/components/ui/super-table/types';
import { AppButton } from '@/components/ui/app-button';
import { Subscriber } from '@/lib/types/email-marketing';
import { useT } from '@/lib/hooks/useT';
import { formatText } from '@/lib/utils/language';
import { suppressionMark } from './suppression';
import { LinkedNames } from '@/components/ui/linked-names';
import { usePermission } from '@/lib/hooks/usePermission';
import { joinNames } from '@/lib/utils/namedItems';

// A mailing list's page asks for this permission (the Mailing Lists menu).
const MAILING_LIST_PERMISSION = 'mailing_lists';
const mailingListHref = (id: string) => `/email-marketing/mailing-lists/${id}`;

interface SubscribersTableProps {
  subscribers: Subscriber[];
  isLoading: boolean;
  isFetching?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  totalCount: number;
  /** Bumped after a write: the lazy list starts over from batch 1. */
  restartKey?: number;
  onAdd: () => void;
  onEdit: (subscriber: Subscriber) => void;
  onDeleteRequest: (ids: string[]) => void;
  onExportRequest?: (params: any) => Promise<Subscriber[]>;
  onStateChange: (state: { page: number; limit: number; search: string; sorting: { id: string; desc: boolean }[] }) => void;
  onDuplicate?: (ids: string[]) => void;
  isDuplicating?: boolean;
  onSuccess?: () => void;
}

const SubscribersTable = ({
  subscribers,
  isLoading,
  isFetching,
  isError,
  errorMessage,
  onRetry,
  totalCount,
  restartKey,
  onAdd,
  onEdit,
  onDeleteRequest,
  onExportRequest,
  onStateChange,
  onDuplicate,
  isDuplicating,
  onSuccess,
}: SubscribersTableProps) => {
  const { t } = useT();
  const text = t.emailSubscribers;
  const { can } = usePermission();
  const canOpenLists = can(MAILING_LIST_PERMISSION);
  const [isSaveAsModalOpen, setIsSaveAsModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [clearSelectionFn, setClearSelectionFn] = useState<(() => void) | null>(null);

  // No `filterVariant` here on purpose. Those four text inputs used to render
  // as an always-visible subheader row, but `manualFiltering` meant MRT never
  // filtered locally and the page only forwarded page/limit/search/sorting to
  // the API - so typing in any of them did nothing at all. The subscribers
  // endpoint supports search and sort, and that is exactly what the toolbar
  // now offers.
  const columns = useMemo<MRT_ColumnDef<Subscriber>[]>(
    () => [
      {
        accessorKey: 'email',
        header: text.columns.email,
        size: 320,
        // A subscriber campaigns skip carries a mark after the address.
        Cell: ({ cell, row }) => {
          const mark = suppressionMark(row.original.suppression_reason, text.suppression);
          return (
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate font-medium text-gray-900">{cell.getValue<string>()}</span>
              {mark && (
                <Tooltip title={text.suppression.tooltip}>
                  <Chip size="small" variant="outlined" color={mark.color} label={mark.label} />
                </Tooltip>
              )}
            </span>
          );
        },
      },
      {
        accessorKey: 'name',
        header: text.columns.name,
        size: 220,
        Cell: ({ cell }) => cell.getValue<string>() || '-',
      },
      {
        accessorKey: 'company',
        header: text.columns.company,
        size: 220,
        Cell: ({ cell }) => cell.getValue<string>() || '-',
      },
      {
        accessorKey: 'position',
        header: text.columns.position,
        size: 180,
        Cell: ({ cell }) => cell.getValue<string>() || '-',
      },
      {
        id: 'mailing_lists',
        header: text.columns.mailingLists,
        size: 260,
        // The API cannot sort by it.
        enableSorting: false,
        // The export file gets every name.
        accessorFn: (row) => joinNames(row.mailing_lists),
        Cell: ({ row }) => (
          <LinkedNames items={row.original.mailing_lists} href={canOpenLists ? mailingListHref : null} />
        ),
      },
    ],
    [text, canOpenLists]
  );

  return (
    <>
      <SuperTable<Subscriber>
        entityLabel={text.entity}
        searchPlaceholder={text.searchPlaceholder}
        tableId="subscribers-table"
        urlKey=""
        exportFileName="Subscribers"
        data={subscribers}
        columns={columns}
        rowCount={totalCount}
        restartKey={restartKey}
        isLoading={isLoading}
        isFetching={isFetching}
        isError={isError}
        errorMessage={errorMessage}
        onRetry={onRetry}
        getRowId={(row) => row.id}
        renderEmptyState={() => (
          <EmptyState
            icon={MailPlus}
            title={text.emptyTitle}
            description={text.emptyDescription}
            action={{ label: text.add, onClick: onAdd, icon: <Plus size={16} /> }}
          />
        )}
        manualPagination={true}
        manualSorting={true}
        manualFiltering={true}
        onStateChange={(state) => {
          onStateChange({
            page: state.pagination.pageIndex + 1,
            limit: state.pagination.pageSize,
            search: state.globalFilter || '',
            sorting: state.sorting || [],
          });
        }}
        // Class A in the README rule: a scalar record with no route of its
        // own, so the row opens the edit modal rather than navigating.
        onRowClick={(row) => onEdit(row)}
        onExportRequest={onExportRequest}
        features={{
          // Every column here carries an explicit `size`, which virtualization
          // requires: it forces MRT into `layoutMode: 'grid'`, where widths come
          // from the column def instead of the browser's natural table layout.
          virtualize: true,
          pagination: true,
          globalFilter: true,
          columnFilters: false,
          sorting: true,
          rowSelection: 'multi',
          columnVisibility: true,
          densityToggle: true,
          fullScreenToggle: true,
          export: { excel: true, csv: true },
          urlSync: true,
        }}
        renderBulkActions={({ selectedRows, clearSelection }) => (
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <AppButton
              variantStyle="primary"
              color="success"
              startIcon={<Save size={16} />}
              onClick={() => {
                setSelectedIds((selectedRows as Subscriber[]).map((r) => r.id));
                setClearSelectionFn(() => clearSelection);
                setIsSaveAsModalOpen(true);
              }}
            >
              {text.bulk.saveAs}
            </AppButton>
            <AppButton
              variantStyle="outline"
              startIcon={<Copy size={16} />}
              disabled={isDuplicating}
              onClick={() => {
                const ids = (selectedRows as Subscriber[]).map((r) => r.id);
                if (onDuplicate) onDuplicate(ids);
                clearSelection();
              }}
            >
              {isDuplicating ? text.bulk.duplicating : formatText(text.bulk.duplicate, { count: selectedRows.length })}
            </AppButton>
            <AppButton
              variantStyle="danger"
              color="danger"
              startIcon={<Trash2 size={16} />}
              onClick={() => {
                const ids = (selectedRows as Subscriber[]).map((r) => r.id);
                onDeleteRequest(ids);
                clearSelection();
              }}
            >
              {formatText(text.bulk.delete, { count: selectedRows.length })}
            </AppButton>
          </Stack>
        )}
        rowActions={[
          {
            id: 'edit',
            label: text.actions.edit,
            icon: <Pencil size={16} />,
            onClick: (row) => onEdit(row),
          },
          {
            id: 'duplicate',
            label: text.actions.duplicate,
            icon: <Copy size={16} />,
            hidden: () => !onDuplicate,
            onClick: (row) => onDuplicate?.([row.id]),
          },
          {
            // Pinned rather than tucked into the menu: culling a subscriber
            // list is daily work here, and burying Delete behind two clicks
            // would be a real regression for the people who do it.
            id: 'delete',
            label: text.actions.delete,
            icon: <Trash2 size={16} />,
            placement: 'quick',
            destructive: true,
            onClick: (row) => onDeleteRequest([row.id]),
          },
        ]}
      />


      <SaveAsModal
        open={isSaveAsModalOpen}
        onClose={() => setIsSaveAsModalOpen(false)}
        selectedIds={selectedIds}
        sourceType="subscriber"
        onSuccess={() => {
          if (clearSelectionFn) clearSelectionFn();
          if (onSuccess) onSuccess();
        }}
      />
    </>
  );
};

export default SubscribersTable;
