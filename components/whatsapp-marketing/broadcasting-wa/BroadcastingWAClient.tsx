"use client";

import { useState, useMemo } from 'react';
import { Box, Stack } from '@mui/material';
import { Plus, Copy, Trash2 } from 'lucide-react';
import { AppButton } from '@/components/ui/app-button';
import PageHeader from '@/components/ui/page-header';
import { PageTour } from '@/components/tour/PageTour';
import { TourButton } from '@/components/tour/TourButton';
import { WA_BROADCAST_PREVIEWS } from '@/components/tour/previews/BroadcastPreviews';
import { SuperTableState } from '@/components/ui/super-table';
import { useAuth } from '@/lib/context/AuthContext';
import { notify } from '@/lib/notifications';
import { handleError } from '@/lib/utils/errorHandler';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';

import BroadcastingWATable from '@/components/whatsapp-marketing/broadcasting-wa/BroadcastingWATable';
import {
  broadcastsKey,
  useBroadcasts,
  useDeleteBroadcast,
  useDuplicateBroadcast,
} from '@/lib/hooks/useBroadcasts';
import { useListRefresh } from '@/lib/hooks/useListRefresh';
import { useSalesChanged } from '@/lib/store/salesChanges';
import { usePageTour } from '@/lib/hooks/usePageTour';
import { WA_BROADCAST_EMPTY_TOUR, WA_BROADCAST_TOUR } from '@/lib/tours/waBroadcasts';
import { BROADCAST_SORT_KEYS, BroadcastCampaign } from '@/lib/types/whatsapp-marketing';
import { toApiSort } from '@/lib/utils/apiSort';
import { fetchBroadcasts } from '@/lib/api';
import { useT } from '@/lib/hooks/useT';
import { dateLocale, formatText, pluralText } from '@/lib/utils/language';
import { broadcastStatusChip } from './broadcastStatus';

// Modals (to be created)
import AddBroadcastModal from '@/components/whatsapp-marketing/broadcasting-wa/modals/AddBroadcastModal';
import ViewBroadcastStatsModal from '@/components/whatsapp-marketing/broadcasting-wa/modals/ViewBroadcastStatsModal';
import EditBroadcastModal from './modals/EditBroadcastModal';

export default function BroadcastingWAClient() {
  const { t, language, nav } = useT();
  const text = t.waBroadcasts;
  const locale = dateLocale(language);
  const [isAddModalOpen, setAddModalOpen] = useState(false);
  const [isEditModalOpen, setEditModalOpen] = useState(false);
  const [isViewModalOpen, setViewModalOpen] = useState(false);
  const [selectedBroadcast, setSelectedBroadcast] = useState<BroadcastCampaign | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [broadcastToDelete, setBroadcastToDelete] = useState<BroadcastCampaign | null>(null);
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<{
    broadcasts: BroadcastCampaign[];
    clearSelection: () => void;
  } | null>(null);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  const { token } = useAuth();
  const deleteMutation = useDeleteBroadcast();
  const duplicateMutation = useDuplicateBroadcast();

  // SuperTable State Hook
  const [tableState, setTableState] = useState({
    pageIndex: 0,
    pageSize: 25,
    globalFilter: "",
    columnFilters: [] as { id: string; value: unknown }[],
    sorting: [{ id: "created_at", desc: true }] as { id: string; desc: boolean }[],
  });

  const handleTableStateChange = (state: SuperTableState) => {
    setTableState({
      pageIndex: state.pagination.pageIndex,
      pageSize: state.pagination.pageSize,
      globalFilter: state.globalFilter,
      columnFilters: state.columnFilters || [],
      sorting: state.sorting || [],
    });
  };

  const getFilterValue = (id: string) => {
    const filter = tableState.columnFilters.find((f: { id: string; value: unknown }) => f.id === id);
    return filter ? (filter.value as string) : "";
  };

  const pageParam = tableState.pageIndex + 1; // Backend 1-indexed
  const limitParam = tableState.pageSize;
  const searchParam = tableState.globalFilter || "";
  const statusParam = getFilterValue("status") || undefined;

  // Server-side sorting (sort_by/sort_order contract), on the keys
  // GET /broadcasts accepts.
  const { sortBy: sortByParam, sortOrder: sortOrderParam } = toApiSort(
    tableState.sorting,
    BROADCAST_SORT_KEYS
  );

  // React Query Fetcher (Main Table Data)
  const {
    data: broadcastsResponse,
    isLoading,
    isError,
    error,
    refetch,
  } = useBroadcasts(pageParam, limitParam, searchParam, statusParam, sortByParam, sortOrderParam);

  const totalCount = broadcastsResponse?.data?.total || 0;
  const broadcasts = broadcastsResponse?.data?.broadcasts || [];

  // The guide starts once the list has loaded: with broadcasts it shows the
  // rows, without any it shows where they will appear.
  const hasLoaded = broadcastsResponse !== undefined && !isLoading && !isError;
  const tour = usePageTour(broadcasts.length === 0 ? WA_BROADCAST_EMPTY_TOUR : WA_BROADCAST_TOUR, { ready: hasLoaded });

  // Loading state and batch-1 refresh around every write on this page.
  const listRefresh = useListRefresh({
    batchIndex: tableState.pageIndex,
    firstBatchKey: broadcastsKey(1, limitParam, searchParam, statusParam, sortByParam, sortOrderParam),
  });
  useSalesChanged(['broadcast'], () => void listRefresh.refreshAfterSave());

  // Export logic (Do-While loop to fetch all pages)
  const handleExportRequest = async (): Promise<BroadcastCampaign[]> => {
    if (!token) throw new Error("No authorization token");
    let allData: BroadcastCampaign[] = [];
    let currentPage = 1;
    let totalPages = 1;

    do {
      const resp = await fetchBroadcasts(token, currentPage, 1000, searchParam, statusParam);
      if (!resp.success) throw new Error("Failed to fetch data for export");
      allData = [...allData, ...resp.data.broadcasts];
      totalPages = resp.data.total_pages;
      currentPage++;
    } while (currentPage <= totalPages);

    return allData;
  };

  const handleOpenAddModal = () => setAddModalOpen(true);
  const handleCloseModals = () => {
    setAddModalOpen(false);
    setEditModalOpen(false);
    setViewModalOpen(false);
    setSelectedBroadcast(null);
  };

  const handleEdit = (broadcast: BroadcastCampaign) => {
    setSelectedBroadcast(broadcast);
    setEditModalOpen(true);
  };

  const handleView = (broadcast: BroadcastCampaign) => {
    setSelectedBroadcast(broadcast);
    setViewModalOpen(true);
  };

  // The Create and Edit modals save on their own and only tell us afterwards.
  const handleModalSaved = () => listRefresh.refreshAfterSave();

  const handleDuplicate = (broadcast: BroadcastCampaign) =>
    listRefresh.run(async () => {
      try {
        await duplicateMutation.mutateAsync([broadcast.id]);
        notify.success(formatText(text.toasts.duplicated, { name: broadcast.name }));
        await listRefresh.refresh();
      } catch (err: any) {
        handleError(err, "Duplicate Broadcast");
      }
    });

  const handleBulkDuplicate = (selectedRows: BroadcastCampaign[], clearSelection: () => void) =>
    listRefresh.run(async () => {
      if (!selectedRows.length) return;
      try {
        const ids = selectedRows.map(r => r.id);
        await duplicateMutation.mutateAsync(ids);
        notify.success(pluralText(text.toasts.duplicatedMany, selectedRows.length, locale));
        clearSelection();
        await listRefresh.refresh();
      } catch (err: any) {
        handleError(err, "Duplicate Broadcasts");
      }
    });

  // Mirrors CampaignsClient's bulk delete: only Draft rows are deletable,
  // others are skipped and reported (no bulk delete endpoint — loop singles).
  const handleBulkDelete = (
    selectedRows: BroadcastCampaign[],
    clearSelection: () => void
  ) => {
    setBulkDeleteTarget({ broadcasts: selectedRows, clearSelection });
  };

  const performBulkDelete = () => listRefresh.run(async () => {
    if (!bulkDeleteTarget) return;
    const { broadcasts: selectedBroadcasts, clearSelection } = bulkDeleteTarget;
    setIsBulkDeleting(true);
    let successCount = 0;
    let failCount = 0;
    let skippedCount = 0;
    const skippedNames: string[] = [];

    for (const broadcast of selectedBroadcasts) {
      // Skip if status is not deletable (backend only allows Draft)
      if (broadcast.status.toLowerCase() !== 'draft') {
        skippedCount++;
        skippedNames.push(`${broadcast.name} (${broadcastStatusChip(broadcast.status, text.statuses).label})`);
        continue;
      }

      try {
        await deleteMutation.mutateAsync(broadcast.id);
        successCount++;
      } catch {
        failCount++;
      }
    }

    setIsBulkDeleting(false);
    setBulkDeleteTarget(null);
    clearSelection();

    if (successCount > 0) notify.success(pluralText(text.toasts.deletedMany, successCount, locale));
    if (failCount > 0) notify.error(pluralText(text.toasts.deleteFailedMany, failCount, locale));
    if (skippedCount > 0) {
      notify.warning(
        pluralText(text.toasts.skippedMany, skippedCount, locale),
        { description: skippedNames.join(', ') }
      );
    }

    await listRefresh.refresh();
  });

  const handleDeleteRequest = (broadcast: BroadcastCampaign) => {
    setBroadcastToDelete(broadcast);
    setConfirmOpen(true);
  };

  const handleConfirmDelete = () =>
    listRefresh.run(async () => {
      if (!broadcastToDelete) return;
      try {
        await deleteMutation.mutateAsync(broadcastToDelete.id);
        notify.success(formatText(text.toasts.deleted, { name: broadcastToDelete.name }));
      } catch (err: any) {
        handleError(err, "Delete Broadcast");
      } finally {
        setConfirmOpen(false);
        setBroadcastToDelete(null);
      }
      // After the popup has closed, so it does not wait on the list.
      await listRefresh.refresh();
    });

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      <PageHeader
        title={text.title}
        titleAction={tour.enabled && <TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />}
        breadcrumbs={[
          { label: nav("WhatsApp Marketing") },
          { label: nav("Broadcasts") },
        ]}
      />
      <PageTour tour={tour} text={t.tour.waBroadcasts} previews={WA_BROADCAST_PREVIEWS} />

      <BroadcastingWATable
        broadcasts={broadcasts}
        isLoading={isLoading || listRefresh.isRefreshing}
        restartKey={listRefresh.restartKey}
        isError={isError}
        errorMessage={isError && error ? handleError(error, "Fetch Broadcasts") : undefined}
        onRetry={() => refetch()}
        onAdd={handleOpenAddModal}
        rowCount={totalCount}
        onStateChange={handleTableStateChange}
        onExportRequest={handleExportRequest}
        onEdit={handleEdit}
        onDelete={handleDeleteRequest}
        onView={handleView}
        onDuplicate={handleDuplicate}
        renderTopLeftToolbar={() => (
          <Box className="flex gap-2">
            <AppButton
              data-tour="broadcast-create"
              onClick={handleOpenAddModal}
              startIcon={<Plus size={16} />}
            >
              <span className="hidden sm:inline">{text.create}</span>
            </AppButton>
          </Box>
        )}
        renderBulkActions={({ selectedRows, clearSelection }) => (
          <Box className="flex gap-2">
            <AppButton
              variantStyle="primary"
              onClick={() => handleBulkDuplicate(selectedRows, clearSelection)}
              startIcon={<Copy size={16} />}
              isLoading={duplicateMutation.isPending}
            >
              {formatText(text.bulk.duplicate, { count: selectedRows.length })}
            </AppButton>
            <AppButton
              variantStyle="danger"
              onClick={() => handleBulkDelete(selectedRows, clearSelection)}
              startIcon={<Trash2 size={16} />}
              disabled={isBulkDeleting}
            >
              {isBulkDeleting ? text.bulk.deleting : formatText(text.bulk.delete, { count: selectedRows.length })}
            </AppButton>
          </Box>
        )}
      />

      <AddBroadcastModal
        open={isAddModalOpen}
        onClose={handleCloseModals}
        onSaved={handleModalSaved}
      />

      <EditBroadcastModal
        open={isEditModalOpen}
        onClose={handleCloseModals}
        onSaved={handleModalSaved}
        broadcast={selectedBroadcast}
      />

      <ViewBroadcastStatsModal
        open={isViewModalOpen}
        onClose={handleCloseModals}
        broadcast={selectedBroadcast}
      />

      <ConfirmationPopup
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        title={text.deleteConfirm.title}
        description={formatText(text.deleteConfirm.description, { name: broadcastToDelete?.name ?? "" })}
        confirmText={text.deleteConfirm.confirm}
        cancelText={text.deleteConfirm.cancel}
        variant="danger"
        isLoading={deleteMutation.isPending}
      />

      <ConfirmationPopup
        isOpen={!!bulkDeleteTarget}
        onClose={() => setBulkDeleteTarget(null)}
        onConfirm={performBulkDelete}
        title={pluralText(text.bulkDeleteConfirm.title, bulkDeleteTarget?.broadcasts.length ?? 0, locale)}
        description={text.bulkDeleteConfirm.description}
        confirmText={text.bulkDeleteConfirm.confirm}
        cancelText={text.bulkDeleteConfirm.cancel}
        variant="danger"
        isLoading={isBulkDeleting}
      />
    </div>
  );
}
