// components/whatsapp-marketing/group-broadcasting/GroupBroadcastingClient.tsx
"use client";

import { Card } from '@mui/material';
import { useEffect, useState } from 'react';
import GroupBroadcastingTable from './GroupBroadcastingTable';
import PageHeader from '@/components/ui/page-header';
import { PageTour } from '@/components/tour/PageTour';
import { TourButton } from '@/components/tour/TourButton';
import { WA_GROUP_PREVIEWS } from '@/components/tour/previews/GroupPreviews';
import type { SuperTableState } from '@/components/ui/super-table';
import {
  BROADCAST_GROUP_SORT_KEYS,
  type GroupBroadcast,
  type GroupBroadcastsParams,
} from '@/lib/types/whatsapp-marketing';
import { toApiSort } from '@/lib/utils/apiSort';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';
import { notify } from '@/lib/notifications';
import AddGroupBroadcastModal from './modals/AddGroupBroadcastModal';
import EditGroupBroadcastModal from './modals/EditGroupBroadcastModal';
import {
  groupBroadcastsKey,
  useDeleteGroupBroadcast,
  useDuplicateGroupBroadcasts,
  useGroupBroadcasts,
} from '@/lib/hooks/useGroupBroadcasts';
import { useListRefresh } from '@/lib/hooks/useListRefresh';
import { useSalesChanged } from '@/lib/store/salesChanges';
import { usePageTour } from '@/lib/hooks/usePageTour';
import { useT } from '@/lib/hooks/useT';
import { dateLocale, formatText, pluralText } from '@/lib/utils/language';
import { WA_GROUP_EMPTY_TOUR, WA_GROUP_TOUR } from '@/lib/tours/waGroups';

export default function GroupBroadcastingClient() {
  const { t, language, nav } = useT();
  const text = t.waGroups;
  const locale = dateLocale(language);
  const [isAddModalOpen, setAddModalOpen] = useState(false);
  const [isEditModalOpen, setEditModalOpen] = useState(false);
  const [broadcastToEdit, setBroadcastToEdit] = useState<GroupBroadcast | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [idsToDelete, setIdsToDelete] = useState<string[]>([]);
  // The group's name for a single delete; null for a bulk delete.
  const [deleteName, setDeleteName] = useState<string | null>(null);

  // Page, search and sort driven by SuperTable and applied by the API.
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 25 });
  const [search, setSearch] = useState('');
  const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([]);
  const { sortBy, sortOrder } = toApiSort(sorting, BROADCAST_GROUP_SORT_KEYS);
  const listParams: GroupBroadcastsParams = {
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: search || undefined,
    sort_by: sortBy,
    sort_order: sortOrder,
  };
  const { data, isLoading, isError, error, refetch } = useGroupBroadcasts(listParams);

  useEffect(() => {
    if (isError && error) {
      notify.error(text.fetchFailed);
    }
  }, [isError, error, text.fetchFailed]);

  const broadcasts = data?.data?.broadcast_groups || [];
  const totalCount = data?.data?.total || 0;

  // The guide starts once the list has loaded: with groups it shows the rows,
  // without any it shows where they will appear.
  const hasLoaded = data !== undefined && !isLoading && !isError;
  const tour = usePageTour(broadcasts.length === 0 ? WA_GROUP_EMPTY_TOUR : WA_GROUP_TOUR, { ready: hasLoaded });

  const deleteMutation = useDeleteGroupBroadcast();
  const duplicateMutation = useDuplicateGroupBroadcasts();
  const duplicatingIds = duplicateMutation.isPending
    ? duplicateMutation.variables?.broadcast_group_ids ?? []
    : [];

  // Loading state and batch-1 refresh around every write on this page.
  const listRefresh = useListRefresh({
    batchIndex: pagination.pageIndex,
    firstBatchKey: groupBroadcastsKey({ ...listParams, page: 1 }),
  });
  useSalesChanged(['broadcast_group'], () => void listRefresh.refreshAfterSave());

  const handleStateChange = (state: SuperTableState) => {
    setPagination({
      pageIndex: state.pagination.pageIndex,
      pageSize: state.pagination.pageSize,
    });
    setSearch(state.globalFilter || '');
    setSorting(state.sorting ?? []);
  };

  const handleOpenAddModal = () => {
    setAddModalOpen(true);
  };

  const handleCloseModals = () => {
    setAddModalOpen(false);
    setEditModalOpen(false);
    setBroadcastToEdit(null);
  };

  // Add and Edit save inside their modals and call this afterwards.
  const handleSuccess = () => {
    handleCloseModals();
    void listRefresh.refreshAfterSave();
  };

  const handleEdit = (broadcast: GroupBroadcast) => {
    setBroadcastToEdit(broadcast);
    setEditModalOpen(true);
  };

  const handleDuplicate = (ids: string[], clearSelection?: () => void) =>
    listRefresh.run(async () => {
      try {
        await duplicateMutation.mutateAsync({ broadcast_group_ids: ids });
        notify.success(pluralText(text.toasts.duplicated, ids.length, locale));
        clearSelection?.();
        await listRefresh.refresh();
      } catch (err: any) {
        notify.error(err.message || text.toasts.duplicateFailed);
      }
    });

  const handleDeleteRequest = (broadcast: GroupBroadcast) => {
    setIdsToDelete([broadcast.id]);
    setDeleteName(broadcast.name);
    setConfirmOpen(true);
  };

  const handleBulkDeleteRequest = (ids: string[]) => {
    setIdsToDelete(ids);
    setDeleteName(null);
    setConfirmOpen(true);
  };

  const handleConfirmDelete = () =>
    listRefresh.run(async () => {
      if (idsToDelete.length === 0) return;
      try {
        await deleteMutation.mutateAsync({ broadcast_group_ids: idsToDelete });
        notify.success(pluralText(text.toasts.deleted, idsToDelete.length, locale));
        setConfirmOpen(false);
        setIdsToDelete([]);
      } catch (err: any) {
        // The popup stays open to retry; nothing was deleted.
        notify.error(err.message || text.toasts.deleteFailed);
        return;
      }
      await listRefresh.refresh();
    });

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      <PageHeader
        title={text.title}
        titleAction={tour.enabled && <TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />}
        breadcrumbs={[
          { label: nav("WhatsApp Marketing") },
          { label: text.title },
        ]}
      />
      <PageTour tour={tour} text={t.tour.waGroups} previews={WA_GROUP_PREVIEWS} />

      <Card sx={{ borderRadius: 4, padding: 1 }}>
        <GroupBroadcastingTable
          broadcasts={broadcasts}
          isLoading={isLoading || listRefresh.isRefreshing}
          isError={isError}
          onRetry={() => refetch()}
          totalCount={totalCount}
          restartKey={listRefresh.restartKey}
          onStateChange={handleStateChange}
          onAdd={handleOpenAddModal}
          onEdit={handleEdit}
          onDuplicate={handleDuplicate}
          duplicatingIds={duplicatingIds}
          onDeleteRequest={handleDeleteRequest}
          onBulkDeleteRequest={handleBulkDeleteRequest}
        />
      </Card>

      <AddGroupBroadcastModal
        open={isAddModalOpen}
        onClose={handleCloseModals}
        onSuccess={handleSuccess}
      />

      <EditGroupBroadcastModal
        open={isEditModalOpen}
        onClose={handleCloseModals}
        onSuccess={handleSuccess}
        broadcast={broadcastToEdit}
      />

      <ConfirmationPopup
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        title={text.deleteConfirm.title}
        description={
          deleteName !== null
            ? formatText(text.deleteConfirm.single, { name: deleteName })
            : pluralText(text.deleteConfirm.many, idsToDelete.length, locale)
        }
        confirmText={text.deleteConfirm.confirm}
        cancelText={text.deleteConfirm.cancel}
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
