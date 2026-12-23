// components/email-marketing/mailing-lists/MailingListsTable.tsx
"use client";

import { format } from 'date-fns';
import { Mail, Pencil, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';

import { EmptyState } from '@/components/ui/empty-state';
import { SuperTable, MRT_ColumnDef, SuperTableState } from '@/components/ui/super-table';
import { MailingList } from '@/lib/types/email-marketing';
import { useT } from '@/lib/hooks/useT';
import { dateLocale } from '@/lib/utils/language';
import { dateFnsLocale } from '@/lib/utils/dateFnsLocale';

// The page owns the query (MailingListsClient), as on Subscribers: the writes
// happen there, and it has to refresh the list after each one.
interface MailingListsTableProps {
  lists: MailingList[];
  totalCount: number;
  isLoading: boolean;
  isFetching?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  /** Bumped after a write: the lazy list starts over from batch 1. */
  restartKey?: number;
  onStateChange: (state: SuperTableState) => void;
  onExportRequest: (params: {
    onProgress?: (fetched: number, total: number) => void;
  }) => Promise<MailingList[]>;
  onAdd: () => void;
  onEdit: (list: MailingList) => void;
  onDeleteRequest: (list: MailingList) => void;
}

const MailingListsTable = ({
  lists,
  totalCount,
  isLoading,
  isFetching,
  isError,
  onRetry,
  restartKey,
  onStateChange,
  onExportRequest,
  onAdd,
  onEdit,
  onDeleteRequest,
}: MailingListsTableProps) => {
  const router = useRouter();
  const { t, language } = useT();
  const text = t.emailLists;

  const columns = useMemo<MRT_ColumnDef<MailingList>[]>(
    () => [
      {
        accessorKey: 'name',
        header: text.columns.name,
        Cell: ({ cell }) => (
          <span className="font-semibold text-gray-900">{cell.getValue<string>()}</span>
        ),
      },
      {
        accessorKey: 'subscriber_count',
        header: text.columns.subscribers,
        size: 130,
        Cell: ({ cell }) => (
          <span data-tour="mailing-list-count">{cell.getValue<number>()?.toLocaleString(dateLocale(language)) ?? 0}</span>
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
    <SuperTable<MailingList>
      entityLabel={text.entity}
      searchPlaceholder={text.searchPlaceholder}
      tableId="mailing-lists-table"
      urlKey=""
      exportFileName="Mailing Lists"
      columns={columns}
      data={lists}
      getRowId={(row) => row.id}
      isLoading={isLoading}
      isFetching={isFetching}
      isError={isError}
      errorMessage={text.loadFailed}
      onRetry={onRetry}
      restartKey={restartKey}
      manualPagination={true}
      manualSorting={true}
      manualFiltering={true}
      rowCount={totalCount}
      onStateChange={onStateChange}
      onExportRequest={onExportRequest as any}
      // The name is the way in: a real link, so it works with middle-click,
      // Cmd-click and the keyboard. Row click stays as a mouse convenience.
      primaryColumn={{
        accessorKey: 'name',
        href: (row) => `/email-marketing/mailing-lists/${row.id}`,
      }}
      onRowClick={(row) => router.push(`/email-marketing/mailing-lists/${row.id}`)}
      rowActions={[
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
          icon={Mail}
          title={text.emptyTitle}
          description={text.emptyDescription}
          action={{ label: text.add, onClick: onAdd, icon: <Plus size={16} /> }}
        />
      )}
      features={{
        // The API grew sort_by/sort_order (name, subscriber_count, created_at),
        // so this list is no longer stuck on newest-first.
        sorting: true,
        globalFilter: true,
        columnFilters: false,
        pagination: true,
        columnVisibility: true,
        densityToggle: true,
        fullScreenToggle: true,
        urlSync: true,
        export: { excel: true, csv: true },
      }}
    />
  );
};

export default MailingListsTable;
