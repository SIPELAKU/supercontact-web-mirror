// components/whatsapp-marketing/templates/BroadcastTemplatesTable.tsx
"use client";

import { useMemo } from 'react';
import { Box, Tooltip } from '@mui/material';
import { Plus } from 'lucide-react';
import { format } from 'date-fns';

import { SuperTable, type SuperTableState } from '@/components/ui/super-table';
import type { MRT_ColumnDef } from '@/components/ui/super-table/types';
import { AppButton } from '@/components/ui/app-button';
import {
  BROADCAST_TEMPLATE_APPROVAL_STATUSES,
  TEMPLATE_LANGUAGES,
  type BroadcastTemplate,
} from '@/lib/types/whatsapp-marketing';
import { primaryContentType } from '@/lib/utils/whatsapp-template';
import { Stack } from '@mui/material';
import { Copy, Trash2, LayoutTemplate } from 'lucide-react';
import { TemplateApprovalStatusBadge } from './TemplateApprovalBadge';
import { bulkDeleteBlockReason, isDeletableTemplate } from './templateDeletion';
import { EmptyState } from '@/components/ui/empty-state';
import { useT } from '@/lib/hooks/useT';
import { dateFnsLocale } from '@/lib/utils/dateFnsLocale';
import { dateLocale, formatText } from '@/lib/utils/language';

interface BroadcastTemplatesTableProps {
  templates: BroadcastTemplate[];
  isLoading: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  totalCount: number;
  resetPageKey?: string;
  restartKey?: number;
  /** Search, filters and sorting all go to the API. */
  onStateChange: (state: SuperTableState) => void;
  onCreate: () => void;
  onEdit: (template: BroadcastTemplate) => void;
  onDuplicate: (ids: string[]) => void;
  onDeleteRequest: (ids: string[]) => void;
}

const BroadcastTemplatesTable = ({
  templates,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  totalCount,
  resetPageKey,
  restartKey,
  onStateChange,
  onCreate,
  onEdit,
  onDuplicate,
  onDeleteRequest,
}: BroadcastTemplatesTableProps) => {
  const { t, language } = useT();
  const text = t.waTemplates;

  const columns = useMemo<MRT_ColumnDef<BroadcastTemplate>[]>(
    () => [
      {
        accessorKey: 'friendly_name',
        header: text.columns.name,
        Cell: ({ row }) => (
          <div className="flex flex-col">
            <span className="font-semibold text-[#5479EE] group-hover:underline">
              {row.original.friendly_name}
            </span>
            <span className="text-xs text-gray-500 font-mono">
              {row.original.provider_content_sid}
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'language',
        header: text.columns.language,
        Cell: ({ cell }) => cell.getValue<string>() || '-',
      },
      {
        accessorKey: 'types',
        header: text.columns.contentType,
        // Not a sort key of GET /broadcast-templates.
        enableSorting: false,
        Cell: ({ row }) => {
          // The template's REAL type, not its text fallback. Every rich type
          // ships a `twilio/text` beside it and JSONB sorts keys by length, so
          // `Object.keys(types)[0]` was `twilio/text` for every rich template.
          const primary = primaryContentType(row.original.types);
          return primary ? primary.replace(/^(twilio|whatsapp)\//, '') : '-';
        },
      },
      {
        accessorKey: 'whatsapp_approval_status',
        header: text.columns.approvalStatus,
        Cell: ({ row }) => (
          // The page guide points at the cell (lib/tours/waTemplates.ts): the
          // badge is also on the template page.
          <span data-tour="template-status" className="inline-flex">
            <TemplateApprovalStatusBadge status={row.original.whatsapp_approval_status} />
          </span>
        ),
      },
      {
        accessorKey: 'updated_at',
        header: text.columns.updated,
        Cell: ({ cell }) => {
          const date = cell.getValue<string>();
          return date ? format(new Date(date), 'dd MMM yyyy, HH:mm', { locale: dateFnsLocale(language) }) : '-';
        },
      },
    ],
    [text, language]
  );

  return (
    <SuperTable<BroadcastTemplate>
      tableId="broadcast-templates-table"
      data={templates}
      columns={columns}
      rowCount={totalCount}
      resetPageKey={resetPageKey}
      restartKey={restartKey}
      isLoading={isLoading}
      isError={isError}
      errorMessage={errorMessage}
      onRetry={onRetry}
      renderEmptyState={() => (
        <EmptyState
          icon={LayoutTemplate}
          title={text.emptyTitle}
          description={text.emptyDescription}
          action={{ label: text.create, onClick: onCreate, icon: <Plus size={16} /> }}
        />
      )}
      manualPagination={true}
      manualFiltering={true}
      manualSorting={true}
      onStateChange={onStateChange}
      entityLabel={text.entity}
      searchPlaceholder={text.searchPlaceholder}
      filters={[
        {
          id: 'status',
          label: text.filters.approvalStatus,
          type: 'select',
          // API values: shown as they are, in every language.
          options: BROADCAST_TEMPLATE_APPROVAL_STATUSES.map((status) => ({ value: status, label: status })),
        },
        {
          id: 'language',
          label: text.filters.language,
          type: 'select',
          options: TEMPLATE_LANGUAGES.map((option) => ({
            value: option.value,
            label: text.languages[option.value as 'en' | 'id'] ?? option.label,
          })),
        },
      ]}
      features={{
        globalFilter: true,
        sorting: true,
        rowSelection: 'multi',
        columnVisibility: true,
        densityToggle: true,
        fullScreenToggle: true,
        urlSync: true,
      }}
      renderTopLeftToolbar={() => (
        <AppButton
          data-tour="template-create"
          variantStyle="primary"
          onClick={onCreate}
          startIcon={<Plus size={16} />}
        >
          <span className="hidden sm:inline">{text.create}</span>
        </AppButton>
      )}
      renderBulkActions={({ selectedRows, clearSelection }) => {
        const rows = selectedRows as BroadcastTemplate[];
        const deleteBlocked = bulkDeleteBlockReason(rows, text.bulkDeleteBlocked, dateLocale(language));
        return (
          <Stack direction="row" spacing={1}>
            <AppButton
              variantStyle="primary"
              onClick={() => {
                onDuplicate(rows.map((r) => r.id));
                clearSelection();
              }}
            >
              {formatText(text.bulk.duplicate, { count: rows.length })}
            </AppButton>
            {/* The span lets the tooltip work on a disabled button. */}
            <Tooltip title={deleteBlocked ?? ''}>
              <span>
                <AppButton
                  variantStyle="danger"
                  color="danger"
                  startIcon={<Trash2 size={16} />}
                  disabled={!!deleteBlocked}
                  onClick={() => {
                    onDeleteRequest(rows.map((r) => r.id));
                    clearSelection();
                  }}
                >
                  {formatText(text.bulk.delete, { count: rows.length })}
                </AppButton>
              </span>
            </Tooltip>
          </Stack>
        );
      }}
      rowActions={[
        {
          id: 'duplicate',
          label: text.actions.duplicate,
          icon: <Copy size={16} />,
          onClick: (row) => onDuplicate([row.id]),
        },
        {
          id: 'delete',
          label: text.actions.delete,
          icon: <Trash2 size={16} />,
          destructive: true,
          disabled: (row) => (isDeletableTemplate(row) ? false : text.approvedDeleteReason),
          onClick: (row) => onDeleteRequest([row.id]),
        },
      ]}
      onRowClick={(row) => onEdit(row)}
      getRowClassName={() => 'group'}
    />
  );
};

export default BroadcastTemplatesTable;
