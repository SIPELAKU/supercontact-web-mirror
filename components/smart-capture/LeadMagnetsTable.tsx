"use client";

import { SmartCapture, SmartCaptureStatus } from '@/lib/models/types';
import { SuperTable } from '@/components/ui/super-table';
import type { MRT_ColumnDef, SuperTableState } from '@/components/ui/super-table/types';
import { AppButton } from '../ui/app-button';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { Eye, FileText, Plus, ChevronDown, Trash2, Copy, Edit3, RefreshCcw, Magnet } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { Chip, IconButton, Tooltip, Menu, MenuItem, CircularProgress } from '@mui/material';
import {
  useUpdateSmartCaptureStatus,
  useDeleteMultipleSmartCaptures,
  useDuplicateSmartCaptures
} from '@/lib/hooks/useSmartCaptures';
import { notify } from '@/lib/notifications';
import { BulkUpdateStatusModal } from '../modal/BulkUpdateStatusModal';
import { ConfirmationPopup } from '../ui/confirmation-popup';
import { themed } from '@/lib/constants/theme';
import { magnetStatusChipSx } from './magnetStatusChipSx';
import { deleteDescription } from './magnetRules';
import { useT } from '@/lib/hooks/useT';
import { dateLocale, formatText } from '@/lib/utils/language';

export interface LeadMagnet extends Partial<SmartCapture> {
  id: string;
  name: string;
  status: SmartCaptureStatus;
  views: number;
  valid_leads: number;
  conversion?: number;
}

interface LeadMagnetsTableProps {
  data: SmartCapture[];
  rowCount?: number;
  isLoading?: boolean;
  isFetching?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onStateChange?: (state: SuperTableState) => void;
  initialState?: any;
}

const StatusCell = ({ row }: { row: SmartCapture }) => {
  const { t } = useT();
  const text = t.smartCapture;
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const { mutate, isPending } = useUpdateSmartCaptureStatus();

  const status = row.status;
  const isActive = status === 'Active';
  const isInactive = status === 'Inactive';

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    // if (isActive) {
    //   notify.info("Active campaigns are locked and cannot be changed here.");
    //   return;
    // }
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleStatusChange = (newStatus: SmartCaptureStatus) => {
    mutate({ ids: [row.id], status: newStatus }, {
      onSuccess: () => {
        notify.success(formatText(text.statusUpdated, { status: newStatus }));
        handleClose();
      },
      onError: (err: any) => {
        notify.error(err.message || text.errorUpdateStatus);
      }
    });
  };

  return (
    <>
      {/* data-st-no-row-click: the chip opens its own menu; without it the
          same click also opens the row (SuperTable's onRowClick).
          data-tour: the page guide points at it (lib/tours/smartCapture.ts). */}
      <Chip
        data-tour="capture-status"
        data-st-no-row-click
        label={isPending ? text.updating : status}
        size="small"
        onClick={handleClick}
        icon={!isPending ? <ChevronDown size={14} /> : undefined}
        disabled={isPending}
        sx={{
          ...magnetStatusChipSx(status),
          fontWeight: 600,
          borderRadius: '6px',
          cursor: 'pointer',
          transition: 'all 0.2s',
          '.MuiChip-icon': {
            color: 'inherit',
            ml: 0.5,
            mr: -0.5,
          }
        }}
      />
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={handleClose}
        PaperProps={{
          sx: {
            mt: 1,
            borderRadius: '12px',
            boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)',
            border: `1px solid ${themed('line', '#F1F5F9')}`,
            minWidth: '140px',
          }
        }}
        transformOrigin={{ horizontal: 'left', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
      >
        {!isActive && (
          <MenuItem
            onClick={() => handleStatusChange('Active')}
            sx={{ fontSize: '13px', fontWeight: 500, py: 1.5, color: '#16A34A', '&:hover': { bgcolor: '#DCFCE7/50' } }}
          >
            {text.setActive}
          </MenuItem>
        )}
        {!isInactive && (
          <MenuItem
            onClick={() => handleStatusChange('Inactive')}
            sx={{ fontSize: '13px', fontWeight: 500, py: 1.5, color: '#EF4444', '&:hover': { bgcolor: '#FEE2E2/50' } }}
          >
            {text.setInactive}
          </MenuItem>
        )}
      </Menu>
    </>
  );
};

const LeadMagnetsTable = ({
  data,
  rowCount = 0,
  isLoading = false,
  isFetching = false,
  isError,
  errorMessage,
  onRetry,
  onStateChange,
  initialState
}: LeadMagnetsTableProps) => {
  const router = useRouter();
  const { t, language } = useT();
  const text = t.smartCapture.list;

  const { mutate: duplicateMutate, isPending: isDuplicating } = useDuplicateSmartCaptures();
  const { mutate: deleteMutate, isPending: isDeleting } = useDeleteMultipleSmartCaptures();

  const [isBulkStatusModalOpen, setIsBulkStatusModalOpen] = useState(false);
  const [selectedBulkIds, setSelectedBulkIds] = useState<string[]>([]);
  const [clearSelectionFn, setClearSelectionFn] = useState<(() => void) | null>(null);
  // The statuses too: the question warns when an active magnet's link stops working.
  const [deleteTarget, setDeleteTarget] = useState<{
    ids: string[];
    statuses: SmartCaptureStatus[];
    clearSelection?: () => void;
  } | null>(null);

  const handleDuplicate = (ids: string[], clearSelection?: () => void) => {
    duplicateMutate(ids, {
      onSuccess: () => {
        notify.success(formatText(text.duplicated, { count: ids.length }));
        if (clearSelection) clearSelection();
      },
      onError: (err: any) => notify.error(err.message || text.duplicateFailed)
    });
  };

  const handleDelete = (magnets: SmartCapture[], clearSelection?: () => void) => {
    setDeleteTarget({ ids: magnets.map((m) => m.id), statuses: magnets.map((m) => m.status), clearSelection });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const { ids, clearSelection } = deleteTarget;
    deleteMutate(ids, {
      onSuccess: () => {
        notify.success(formatText(text.deleted, { count: ids.length }));
        if (clearSelection) clearSelection();
        setDeleteTarget(null);
      },
      onError: (err: any) => notify.error(err.message || text.deleteFailed)
    });
  };

  const columns = useMemo<MRT_ColumnDef<SmartCapture>[]>(
    () => [
      {
        accessorKey: 'name',
        header: text.columns.name,
        Cell: ({ cell }) => (
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 bg-blue-50 text-blue-500 rounded-md">
              <FileText size={16} />
            </div>
            <span className="font-medium text-gray-900">{cell.getValue<string>()}</span>
          </div>
        ),
      },
      {
        accessorKey: 'status',
        header: text.columns.status,
        Cell: ({ row }) => <StatusCell row={row.original} />,
      },
      {
        accessorKey: 'views',
        header: text.columns.views,
        Cell: ({ cell }) => <span className="text-gray-700">{cell.getValue<number>()}</span>,
      },
      {
        accessorKey: 'valid_leads',
        header: text.columns.validLeads,
        Cell: ({ cell }) => <span className="text-blue-600 font-medium">{cell.getValue<number>()}</span>,
      },
      {
        id: 'conversion',
        header: text.columns.conversion,
        // accessorFn: (row) => (row as any).conversion ?? 0,
        accessorKey: 'conversions',
        Cell: ({ cell }) => <span className="text-gray-700">{cell.getValue<number>()}%</span>,
      },
    ],
    [text]
  );

  return (
    <>
      <SuperTable<SmartCapture>
        entityLabel={text.entity}
        searchPlaceholder={text.search}
        tableId="lead-magnets-table"
        urlKey=""
        data={data}
        columns={columns}
        rowCount={rowCount}
        isLoading={isLoading}
        isFetching={isFetching || isDuplicating || isDeleting}
        isError={isError}
        errorMessage={errorMessage}
        onRetry={onRetry}
        renderEmptyState={() => (
          <EmptyState
            icon={Magnet}
            title={text.empty}
            description={text.emptyDescription}
            action={{
              label: text.add,
              onClick: () => router.push('/smart-capture/create'),
              icon: <Plus size={16} />,
            }}
          />
        )}
        manualPagination={true}
        manualSorting={true}
        manualFiltering={true}
        onStateChange={onStateChange}
        initialState={initialState}
        features={{
          urlSync: true,
          pagination: true,
          globalFilter: true,
          columnFilters: false,
          sorting: true,
          rowSelection: 'multi',
          columnVisibility: false,
          densityToggle: false,
          fullScreenToggle: false,
          export: { excel: false, csv: false },
        }}
        // The guard that used to live here - sniffing for closest('button')
        // and closest('.MuiChip-root'), plus a stray console.log - is now
        // SuperTable's job via data-st-no-row-click.
        onRowClick={(row) => {
          const path = row.status === 'Draft'
            ? `/smart-capture/edit/${row.id}`
            : `/smart-capture/detail/${row.id}`;
          router.push(path);
        }}
        primaryColumn={{
          accessorKey: 'name',
          href: (row) =>
            row.status === 'Draft'
              ? `/smart-capture/edit/${row.id}`
              : `/smart-capture/detail/${row.id}`,
        }}
        rowActions={[
          {
            id: 'duplicate',
            label: text.duplicate,
            icon: <Copy size={16} />,
            onClick: (row) => handleDuplicate([row.id]),
          },
          {
            id: 'delete',
            label: text.delete,
            icon: <Trash2 size={16} />,
            destructive: true,
            onClick: (row) => handleDelete([row]),
          },
        ]}
        renderBulkActions={({ selectedRows, clearSelection }) => (
          <div className="flex gap-2 items-center">
            <AppButton
              variantStyle="primary"
              startIcon={<Copy size={16} />}
              disabled={isDuplicating}
              onClick={() => handleDuplicate(selectedRows.map(r => r.id), clearSelection)}
            >
              {formatText(text.duplicateCount, { count: selectedRows.length })}
            </AppButton>
            <AppButton
              variantStyle="soft"
              startIcon={<RefreshCcw size={16} />}
              onClick={() => {
                setSelectedBulkIds(selectedRows.map(r => r.id));
                setClearSelectionFn(() => clearSelection);
                setIsBulkStatusModalOpen(true);
              }}
            >
              {formatText(text.updateStatusCount, { count: selectedRows.length })}
            </AppButton>
            <AppButton
              variantStyle="danger"
              startIcon={<Trash2 size={16} />}
              disabled={isDeleting}
              onClick={() => handleDelete(selectedRows, clearSelection)}
            >
              {formatText(text.deleteCount, { count: selectedRows.length })}
            </AppButton>
          </div>
        )}
        renderTopLeftToolbar={() => (
          <>
            {/* Desktop */}
            <div className="hidden md:flex gap-2" data-tour="capture-add">
              <Link href="/smart-capture/create">
                <AppButton
                  variantStyle="primary"
                  startIcon={<Plus size={16} />}
                >
                  {text.add}
                </AppButton>
              </Link>
            </div>

            {/* Mobile */}
            <div className="flex md:hidden gap-2" data-tour="capture-add">
              <Link href="/smart-capture/create">
                <button
                  className="flex items-center justify-center w-9 h-9 rounded-md bg-[#5479EE] text-white hover:bg-[#3F66E0] transition-colors"
                  title={text.add}
                >
                  <Plus size={16} />
                </button>
              </Link>
            </div>
          </>
        )}
      />
      <BulkUpdateStatusModal
        open={isBulkStatusModalOpen}
        onClose={() => setIsBulkStatusModalOpen(false)}
        selectedIds={selectedBulkIds}
        onSuccess={() => {
          if (clearSelectionFn) clearSelectionFn();
        }}
      />
      <ConfirmationPopup
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={formatText(text.deleteTitle, { count: deleteTarget?.ids.length ?? 0 })}
        description={deleteDescription(text, deleteTarget?.statuses ?? [], dateLocale(language))}
        confirmText={text.delete}
        cancelText={text.cancel}
        variant="danger"
        isLoading={isDeleting}
      />
    </>
  );
};

export default LeadMagnetsTable;
