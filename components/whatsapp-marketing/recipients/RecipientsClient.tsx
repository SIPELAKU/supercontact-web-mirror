// components/whatsapp-marketing/recipients/RecipientsClient.tsx
"use client";

import { useCallback, useState } from 'react';
import Cookies from 'js-cookie';

import { notify } from '@/lib/notifications';
import PageHeader from '@/components/ui/page-header';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';
import {
  useWaRecipients,
  useDeleteWaRecipient,
  useBulkDeleteWaRecipients,
  useDuplicateWaRecipients,
  useDeleteAllWaRecipients,
  fetchWaRecipients,
  waRecipientsKey,
} from '@/lib/hooks/useWaRecipients';
import { exportAllPages } from '@/lib/utils/exportAllPages';
import { deleteToast } from './recipientRules';
import { useListRefresh } from '@/lib/hooks/useListRefresh';
import { useSalesChanged } from '@/lib/store/salesChanges';
import RecipientsTable from './RecipientsTable';
import AddRecipientModal from './AddRecipientModal';
import { ImportFileModal } from '@/components/import-history/ImportFileModal';
import { useImportDataChanged } from '@/lib/hooks/useImportDataChanged';
import ImportHistoryModal from '@/components/import-history/ImportHistoryModal';
import { PageTour } from '@/components/tour/PageTour';
import { TourButton } from '@/components/tour/TourButton';
import { WA_RECIPIENT_PREVIEWS } from '@/components/tour/previews/RecipientPreviews';
import { usePageTour } from '@/lib/hooks/usePageTour';
import { WA_RECIPIENT_EMPTY_TOUR, WA_RECIPIENT_TOUR } from '@/lib/tours/waRecipients';
import {
  WA_RECIPIENT_SORT_KEYS,
  type WaRecipient,
  type WaRecipientsParams,
} from '@/lib/types/whatsapp-marketing';
import { toApiSort } from '@/lib/utils/apiSort';
import { useT } from '@/lib/hooks/useT';
import { dateLocale, pluralText } from '@/lib/utils/language';
import { richText } from '@/lib/utils/richText';

export default function RecipientsClient() {
  const { t, language, nav } = useT();
  const text = t.waRecipients;
  const locale = dateLocale(language);
  // Pagination, search & sorting state
  // (limit matches the table's default pageSize of 10)
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([]);

  // Modal / confirm state
  const [isAddModalOpen, setAddModalOpen] = useState(false);
  const [isEditModalOpen, setEditModalOpen] = useState(false);
  const [isImportModalOpen, setImportModalOpen] = useState(false);
  const [isImportHistoryOpen, setImportHistoryOpen] = useState(false);
  const [selectedRecipient, setSelectedRecipient] = useState<WaRecipient | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmAllOpen, setConfirmAllOpen] = useState(false);
  const [selectedToDelete, setSelectedToDelete] = useState<string[] | null>(null);

  // Search is already debounced by SuperTable (500ms) — no extra debounce layer here
  const { sortBy, sortOrder } = toApiSort(sorting, WA_RECIPIENT_SORT_KEYS);

  const listParams: WaRecipientsParams = {
    recipient_type: 'whatsapp',
    page,
    limit,
    search: searchQuery || undefined,
    sort_by: sortBy,
    sort_order: sortOrder,
  };
  const { data, isLoading, isError, error, refetch } = useWaRecipients(listParams);

  const recipients = data?.data?.recipients || [];
  const totalCount = data?.data?.total || 0;

  // `isLoading` is only a load without rows to show yet (the first one, or a
  // page or search not asked before), so the guide waits for real rows.
  const hasLoaded = !isLoading && !isError;
  const tour = usePageTour(recipients.length === 0 ? WA_RECIPIENT_EMPTY_TOUR : WA_RECIPIENT_TOUR, { ready: hasLoaded });

  const deleteMutation = useDeleteWaRecipient();
  const bulkDeleteMutation = useBulkDeleteWaRecipients();
  const deleteAllMutation = useDeleteAllWaRecipients();
  const duplicateMutation = useDuplicateWaRecipients();

  // Loading state and batch-1 refresh around every write on this page.
  const listRefresh = useListRefresh({
    batchIndex: page - 1,
    firstBatchKey: waRecipientsKey({ ...listParams, page: 1 }),
  });
  useSalesChanged(['recipient', 'broadcast_group'], () => void listRefresh.refreshAfterSave());
  useImportDataChanged('recipients', () => void listRefresh.refreshAfterSave());

  // Handlers
  const handleOpenAddModal = () => setAddModalOpen(true);
  const handleCloseModals = () => {
    setAddModalOpen(false);
    setEditModalOpen(false);
    setImportModalOpen(false);
    setSelectedRecipient(null);
  };
  // Add and Edit save inside their modals and call this afterwards.
  const handleSuccess = () => {
    handleCloseModals();
    void listRefresh.refreshAfterSave();
  };
  // An import runs as a background job (FE-4): nothing to reload yet, so hand
  // over to Import History, which refreshes this list when the job completes.
  const handleImportStarted = () => {
    handleCloseModals();
    setImportHistoryOpen(true);
  };

  const handleOpenEditModal = (recipient: WaRecipient) => {
    setSelectedRecipient(recipient);
    setEditModalOpen(true);
  };

  const handleDeleteRequest = (ids: string[]) => {
    if (ids.length > 0) {
      setSelectedToDelete(ids);
      setConfirmOpen(true);
    }
  };

  // A bulk delete and Delete All skip a recipient still linked to a lead or
  // deal; the toast says how many from the API's counts (BE 1.186.0).
  const showDeleteToast = (...args: Parameters<typeof deleteToast>) => {
    const toast = deleteToast(...args);
    notify[toast.kind](toast.title, toast.description ? { description: toast.description } : undefined);
  };

  const handleConfirmDelete = () =>
    listRefresh.run(async () => {
      if (!selectedToDelete) return;
      try {
        if (selectedToDelete.length === 1) {
          // One recipient: deleted, or refused with the API's message.
          await deleteMutation.mutateAsync(selectedToDelete[0]);
          showDeleteToast(text.toasts, null, 1, locale);
        } else {
          const result = await bulkDeleteMutation.mutateAsync(selectedToDelete);
          showDeleteToast(text.toasts, result?.data, selectedToDelete.length, locale);
        }
      } catch (err: any) {
        notify.error(err.message || text.toasts.deleteFailed);
      } finally {
        setConfirmOpen(false);
        setSelectedToDelete(null);
      }
      // After the popup has closed, so it does not wait on the list.
      await listRefresh.refresh();
    });

  const handleConfirmDeleteAll = () =>
    listRefresh.run(async () => {
      try {
        const result = await deleteAllMutation.mutateAsync();
        showDeleteToast(text.toasts, result?.data, result?.data?.total_recipients ?? 0, locale);
      } catch (err: any) {
        notify.error(err.message || text.toasts.deleteAllFailed);
      } finally {
        setConfirmAllOpen(false);
      }
      await listRefresh.refresh();
    });

  const handleDuplicate = (ids: string[], target: string) =>
    listRefresh.run(async () => {
      try {
        await duplicateMutation.mutateAsync({ ids, target });
        notify.success(pluralText(text.toasts.duplicated, ids.length, locale));
        await listRefresh.refresh();
      } catch (err: any) {
        notify.error(err.message || text.toasts.duplicateFailed);
      }
    });

  // Export "all rows": every page of the current search and sort, not only
  // the rows the table has loaded.
  const handleExportRequest = useCallback(
    ({ onProgress }: { onProgress?: (fetched: number, total: number) => void }) => {
      const token = Cookies.get('access_token');
      if (!token) throw new Error('No authentication token');
      return exportAllPages<WaRecipient>(async (exportPage, exportLimit) => {
        const result = await fetchWaRecipients(token, {
          recipient_type: 'whatsapp',
          page: exportPage,
          limit: exportLimit,
          search: searchQuery || undefined,
          sort_by: sortBy,
          sort_order: sortOrder,
        });
        return { items: result?.data?.recipients ?? [], total: result?.data?.total ?? 0 };
      }, onProgress);
    },
    [searchQuery, sortBy, sortOrder]
  );

  const handleStateChange = useCallback(
    (state: { page: number; limit: number; search: string; sorting: { id: string; desc: boolean }[] }) => {
      const searchChanged = state.search !== searchQuery;
      if (searchChanged) setSearchQuery(state.search);
      if (state.limit !== limit) {
        setLimit(state.limit);
        setPage(1);
      } else if (searchChanged) {
        setPage(1); // Reset to first page on search
      } else if (state.page !== page) {
        setPage(state.page);
      }
      setSorting(state.sorting || []);
    },
    [page, limit, searchQuery]
  );

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      <PageHeader
        title={text.title}
        titleAction={tour.enabled && <TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />}
        breadcrumbs={[
          { label: nav('WhatsApp Marketing') },
          { label: nav('Recipients') },
        ]}
      />
      <PageTour tour={tour} text={t.tour.waRecipients} previews={WA_RECIPIENT_PREVIEWS} />

      <RecipientsTable
        recipients={recipients}
        isLoading={isLoading || listRefresh.isRefreshing}
        isError={isError}
        errorMessage={error instanceof Error ? error.message : undefined}
        onRetry={() => refetch()}
        totalCount={totalCount}
        restartKey={listRefresh.restartKey}
        onAdd={handleOpenAddModal}
        onImport={() => setImportModalOpen(true)}
        onImportHistory={() => setImportHistoryOpen(true)}
        onEdit={handleOpenEditModal}
        onDeleteRequest={handleDeleteRequest}
        onDeleteAll={() => setConfirmAllOpen(true)}
        onDuplicate={handleDuplicate}
        onStateChange={handleStateChange}
        isDuplicating={duplicateMutation.isPending}
        onExportRequest={handleExportRequest}
      />

      <AddRecipientModal
        open={isAddModalOpen}
        recipientType="whatsapp"
        onClose={handleCloseModals}
        onSuccess={handleSuccess}
      />

      <AddRecipientModal
        open={isEditModalOpen}
        recipientType="whatsapp"
        initialData={selectedRecipient ?? undefined}
        onClose={handleCloseModals}
        onSuccess={handleSuccess}
      />

      <ImportFileModal
        view="recipients"
        open={isImportModalOpen}
        onClose={handleCloseModals}
        onSuccess={handleImportStarted}
      />

      <ImportHistoryModal
        open={isImportHistoryOpen}
        onClose={() => setImportHistoryOpen(false)}
        view="recipients"
        onDataChanged={() => void listRefresh.refreshAfterSave()}
      />

      {/* Delete Confirmation */}
      <ConfirmationPopup
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        title={text.deleteConfirm.title}
        description={pluralText(text.deleteConfirm.description, selectedToDelete?.length ?? 0, locale)}
        confirmText={text.deleteConfirm.confirm}
        cancelText={text.deleteConfirm.cancel}
        variant="danger"
        isLoading={deleteMutation.isPending || bulkDeleteMutation.isPending}
      />

      {/* Delete All Confirmation */}
      <ConfirmationPopup
        isOpen={confirmAllOpen}
        onClose={() => setConfirmAllOpen(false)}
        onConfirm={handleConfirmDeleteAll}
        title={text.deleteAllConfirm.title}
        description={<>{richText(text.deleteAllConfirm.description, { all: <strong>{text.deleteAllConfirm.all}</strong> })}</>}
        confirmText={text.deleteAllConfirm.confirm}
        cancelText={text.deleteAllConfirm.cancel}
        variant="danger"
        isLoading={deleteAllMutation.isPending}
      />
    </div>
  );
}
