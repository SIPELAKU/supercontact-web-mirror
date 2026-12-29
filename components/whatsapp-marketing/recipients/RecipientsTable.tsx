// components/whatsapp-marketing/recipients/RecipientsTable.tsx
"use client";

import { useMemo, useState } from 'react';
import { Box, Stack, IconButton, Tooltip } from '@mui/material';
import { Copy, History, MessageSquare, Pencil, Plus, Save, Trash2, Upload } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';

import { SuperTable } from '@/components/ui/super-table';
import type { MRT_ColumnDef } from '@/components/ui/super-table/types';
import { AppButton } from '@/components/ui/app-button';
import type { WaRecipient } from '@/lib/types/whatsapp-marketing';
import { SaveAsModal } from "@/components/modal/SaveAsModal";
import { useT } from '@/lib/hooks/useT';
import { formatText } from '@/lib/utils/language';
import { LinkedNames } from '@/components/ui/linked-names';
import { usePermission } from '@/lib/hooks/usePermission';
import { joinNames } from '@/lib/utils/namedItems';

// A group's page asks for this permission (the Groups menu).
const GROUP_PERMISSION = 'broadcast_groups';
const groupHref = (id: string) => `/whatsapp-marketing/group-broadcasting/${id}`;

interface RecipientsTableProps {
  recipients: WaRecipient[];
  isLoading: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  totalCount: number;
  restartKey?: number;
  onAdd: () => void;
  onImport: () => void;
  onImportHistory: () => void;
  onEdit: (recipient: WaRecipient) => void;
  onDeleteRequest: (ids: string[]) => void;
  onDeleteAll?: () => void;
  onDuplicate?: (ids: string[], target: string) => void;
  onStateChange: (state: { page: number; limit: number; search: string; sorting: { id: string; desc: boolean }[] }) => void;
  isDuplicating?: boolean;
  onSuccess?: () => void;
  /** Export "all rows": the page fetches every page of the current query. */
  onExportRequest?: (params: { onProgress?: (fetched: number, total: number) => void }) => Promise<WaRecipient[]>;
}

const RecipientsTable = ({
  recipients,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  totalCount,
  restartKey,
  onAdd,
  onImport,
  onImportHistory,
  onEdit,
  onDeleteRequest,
  onDeleteAll,
  onDuplicate,
  onStateChange,
  isDuplicating,
  onSuccess,
  onExportRequest,
}: RecipientsTableProps) => {
  const text = useT().t.waRecipients;
  const { can } = usePermission();
  const canOpenGroups = can(GROUP_PERMISSION);
  const [isSaveAsModalOpen, setIsSaveAsModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [clearSelectionFn, setClearSelectionFn] = useState<(() => void) | null>(null);

  const columns = useMemo<MRT_ColumnDef<WaRecipient>[]>(
    () => [
      // Every column but Groups is one GET /recipients can sort by (WA_RECIPIENT_SORT_KEYS).
      {
        accessorKey: 'phone_number',
        header: text.columns.phone,
        Cell: ({ cell }) => (
          <span className="font-medium text-gray-900">{cell.getValue<string>()}</span>
        ),
      },
      {
        accessorKey: 'name',
        header: text.columns.name,
        Cell: ({ cell }) => cell.getValue<string>() || '-',
      },
      {
        accessorKey: 'company',
        header: text.columns.company,
        Cell: ({ cell }) => cell.getValue<string>() || '-',
      },
      {
        accessorKey: 'position',
        header: text.columns.position,
        Cell: ({ cell }) => cell.getValue<string>() || text.notAvailable,
      },
      {
        id: 'broadcast_groups',
        header: text.columns.groups,
        // The API cannot sort by it.
        enableSorting: false,
        // The export file gets every name.
        accessorFn: (row) => joinNames(row.broadcast_groups),
        Cell: ({ row }) => (
          <LinkedNames items={row.original.broadcast_groups} href={canOpenGroups ? groupHref : null} />
        ),
      },
    ],
    [text, canOpenGroups]
  );

  return (
    <>
      <SuperTable<WaRecipient>
        tableId="wa-recipients-table"
        data={recipients}
        columns={columns}
        rowCount={totalCount}
        restartKey={restartKey}
        onExportRequest={onExportRequest}
        isLoading={isLoading}
        isError={isError}
        errorMessage={errorMessage}
        onRetry={onRetry}
        renderEmptyState={() => (
          <EmptyState
            icon={MessageSquare}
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
        entityLabel={text.entity}
        searchPlaceholder={text.searchPlaceholder}
        // The four `filterVariant: 'text'` boxes that used to sit under the
        // header are gone. GET /recipients takes page, limit, search, sort_by
        // and sort_order and nothing else, so with `manualFiltering` on they
        // were never able to filter anything - they just looked like they did.
        features={{
          globalFilter: true,
          sorting: true,
          rowSelection: 'multi',
          columnVisibility: true,
          densityToggle: true,
          fullScreenToggle: true,
          export: { excel: true, csv: true },
          urlSync: true,
        }}
        renderTopLeftToolbar={() => (
          <>
            {/* Desktop */}
            <div className="hidden md:flex gap-2">
              <AppButton
                data-tour="recipient-history"
                variantStyle="outline"
                onClick={onImportHistory}
                startIcon={<History size={16} />}
                color="primary"
              >
                {text.importHistory}
              </AppButton>
              <AppButton
                data-tour="recipient-import"
                variantStyle="outline"
                onClick={onImport}
                startIcon={<Upload size={16} />}
                color="primary"
              >
                {text.import}
              </AppButton>
              <AppButton
                data-tour="recipient-add"
                variantStyle="primary"
                onClick={onAdd}
                startIcon={<Plus size={16} />}
              >
                {text.add}
              </AppButton>
            </div>

            {/* Mobile */}
            <div className="flex md:hidden gap-2">
              <button
                data-tour="recipient-history"
                onClick={onImportHistory}
                className="flex items-center justify-center w-9 h-9 rounded-md border border-[#5479EE] text-[#5479EE] hover:bg-blue-50 transition-colors"
                title={text.importHistory}
              >
                <History size={16} />
              </button>
              <button
                data-tour="recipient-import"
                onClick={onImport}
                className="flex items-center justify-center w-9 h-9 rounded-md border border-[#5479EE] text-[#5479EE] hover:bg-blue-50 transition-colors"
                title={text.importRecipients}
              >
                <Upload size={16} />
              </button>
              <button
                data-tour="recipient-add"
                onClick={onAdd}
                className="flex items-center justify-center w-9 h-9 rounded-md bg-[#5479EE] text-white hover:bg-[#3F66E0] transition-colors"
                title={text.add}
              >
                <Plus size={16} />
              </button>
            </div>
          </>
        )}
        renderBulkActions={({ selectedRows, clearSelection }) => (
          <Stack direction="row" spacing={1}>
            <AppButton
              variantStyle="primary"
              color="success"
              startIcon={<Save size={16} />}
              onClick={() => {
                setSelectedIds((selectedRows as WaRecipient[]).map((r) => r.id));
                setClearSelectionFn(() => clearSelection);
                setIsSaveAsModalOpen(true);
              }}
            >
              {text.bulk.saveAs}
            </AppButton>
            <AppButton
              variantStyle="primary"
              disabled={isDuplicating}
              onClick={() => {
                const ids = (selectedRows as WaRecipient[]).map((r) => r.id);
                if (onDuplicate) onDuplicate(ids, 'recipient');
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
                const ids = (selectedRows as WaRecipient[]).map((r) => r.id);
                onDeleteRequest(ids);
                clearSelection();
              }}
            >
              {formatText(text.bulk.delete, { count: selectedRows.length })}
            </AppButton>
            <AppButton
              variantStyle="soft"
              color="danger"
              startIcon={<Trash2 size={16} />}
              onClick={onDeleteAll}
            >
              {text.bulk.deleteAll}
            </AppButton>
          </Stack>
        )}
        // Class A: no route of its own, so the row opens the edit modal.
        onRowClick={(row) => onEdit(row)}
        rowActions={[
          { id: 'edit', label: text.actions.edit, icon: <Pencil size={16} />, onClick: (row) => onEdit(row) },
          {
            id: 'duplicate',
            label: text.actions.duplicate,
            icon: <Copy size={16} />,
            hidden: () => !onDuplicate,
            onClick: (row) => onDuplicate?.([row.id], 'recipient'),
          },
          {
            // Pinned: this is one of the lists people cull daily.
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
        sourceType="recipient"
        onSuccess={() => {
          if (clearSelectionFn) clearSelectionFn();
          if (onSuccess) onSuccess();
        }}
      />
    </>
  );
};

export default RecipientsTable;
