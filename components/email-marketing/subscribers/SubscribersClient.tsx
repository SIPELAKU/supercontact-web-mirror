"use client";

import { useCallback, useState } from 'react';
import { notify } from '@/lib/notifications';
import Cookies from 'js-cookie';
import {
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
} from '@mui/material';
import { History, MoreVertical, Plus, Trash2, Upload } from 'lucide-react';

import SubscribersTable from '@/components/email-marketing/subscribers/SubscribersTable';
import AddSubscriberModal from '@/components/email-marketing/subscribers/modals/AddSubscriberModal';
import EditSubscriberModal from '@/components/email-marketing/subscribers/modals/EditSubscriberModal';
import { ImportFileModal } from '@/components/import-history/ImportFileModal';
import { useImportDataChanged } from '@/lib/hooks/useImportDataChanged';
import ImportHistoryModal from '@/components/import-history/ImportHistoryModal';
import PageHeader from '@/components/ui/page-header';
import { PageTour } from '@/components/tour/PageTour';
import { TourButton } from '@/components/tour/TourButton';
import { EMAIL_SUBSCRIBER_PREVIEWS } from '@/components/tour/previews/SubscriberPreviews';
import { usePageTour } from '@/lib/hooks/usePageTour';
import { EMAIL_SUBSCRIBER_EMPTY_TOUR, EMAIL_SUBSCRIBER_TOUR } from '@/lib/tours/emailSubscribers';
import { AppButton } from '@/components/ui/app-button';
import { useSubscribers, useDeleteSubscriber, useBulkDeleteSubscribers, useDeleteAllSubscribers, useDuplicateSubscribers, subscribersKey } from '@/lib/hooks/useSubscribers';
import { useListRefresh } from '@/lib/hooks/useListRefresh';
import { useSalesChanged } from '@/lib/store/salesChanges';
import { fetchSubscribers } from '@/lib/api/email-marketing/subscribers';
import { Subscriber } from '@/lib/types/email-marketing';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';
import { EXPORT_MAX_PAGES, EXPORT_PAGE_SIZE } from '@/lib/constants/export';
import { useT } from '@/lib/hooks/useT';
import { dateLocale, pluralText } from '@/lib/utils/language';
import { richText } from '@/lib/utils/richText';

export default function SubscribersClient() {
  const { t, language, nav } = useT();
  const text = t.emailSubscribers;
  const locale = dateLocale(language);

  const [isAddModalOpen, setAddModalOpen] = useState(false);
  const [isEditModalOpen, setEditModalOpen] = useState(false);
  const [isImportModalOpen, setImportModalOpen] = useState(false);
  const [isHistoryModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedSubscriber, setSelectedSubscriber] = useState<Subscriber | null>(null);
  const [moreAnchor, setMoreAnchor] = useState<HTMLElement | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedToDelete, setSelectedToDelete] = useState<string[] | null>(null);

  // Server-side pagination, search & sorting state
  // (search is already debounced by SuperTable — no extra debounce layer here)
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25); // matches SuperTable's lazy batch
  const [searchQuery, setSearchQuery] = useState('');
  const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([]);

  const sort = sorting[0];
  const sortBy = sort?.id;
  const sortOrder: 'asc' | 'desc' | undefined = sort ? (sort.desc ? 'desc' : 'asc') : undefined;

  const { data, isLoading, isFetching, isError, error, refetch } = useSubscribers(page, limit, searchQuery, sortBy, sortOrder);

  const subscribers = data?.data?.contacts || [];
  const totalCount = data?.data?.total || 0;

  // `isLoading` is only a load without rows to show yet (the first one, or a
  // page or search not asked before), so the guide waits for real rows.
  const hasLoaded = !isLoading && !isError;
  const hasSubscribers = subscribers.length > 0;
  const tour = usePageTour(hasSubscribers ? EMAIL_SUBSCRIBER_TOUR : EMAIL_SUBSCRIBER_EMPTY_TOUR, { ready: hasLoaded });

  // Loading state and batch-1 refresh around every write on this page. A
  // plain refetch is not enough: the lazy table keeps a batch whose row count
  // and first and last ids did not change, so an edit never showed until F5.
  const listRefresh = useListRefresh({
    batchIndex: page - 1,
    firstBatchKey: subscribersKey(1, limit, searchQuery, sortBy, sortOrder),
  });
  useSalesChanged(['subscriber', 'mailing_list'], () => void listRefresh.refreshAfterSave());
  useImportDataChanged('subscribers', () => void listRefresh.refreshAfterSave());

  const deleteMutation = useDeleteSubscriber();
  const bulkDeleteMutation = useBulkDeleteSubscribers();
  const deleteAllMutation = useDeleteAllSubscribers();
  const duplicateMutation = useDuplicateSubscribers();
  const [confirmAllOpen, setConfirmAllOpen] = useState(false);

  const handleOpenAddModal = () => setAddModalOpen(true);
  const handleOpenImportModal = () => setImportModalOpen(true);
  const handleOpenHistoryModal = () => setHistoryModalOpen(true);
  const handleCloseModals = () => {
    setAddModalOpen(false);
    setEditModalOpen(false);
    setImportModalOpen(false);
    setSelectedSubscriber(null);
  };

  // Add and Edit save inside their modals and call this afterwards.
  const handleSuccess = () => {
    handleCloseModals();
    void listRefresh.refreshAfterSave();
  };

  // An import runs as a background job, so there is nothing to refetch yet when
  // the wizard closes. Hand the user straight to Import History, which polls
  // the job and refreshes this list the moment it finishes — the mechanism
  // the 2-second timer was blindly guessing at.
  const handleImportSuccess = () => {
    handleCloseModals();
    setHistoryModalOpen(true);
  };

  const handleOpenEditModal = (subscriber: Subscriber) => {
    setSelectedSubscriber(subscriber);
    setEditModalOpen(true);
  };

  const handleDeleteRequest = (ids: string[]) => {
    if (ids.length > 0) {
      setSelectedToDelete(ids);
      setConfirmOpen(true);
    }
  };

  const handleConfirmDelete = () =>
    listRefresh.run(async () => {
      if (!selectedToDelete) return;

      try {
        if (selectedToDelete.length === 1) {
          await deleteMutation.mutateAsync(selectedToDelete[0]);
        } else {
          await bulkDeleteMutation.mutateAsync(selectedToDelete);
        }

        notify.success(pluralText(text.toasts.deleted, selectedToDelete.length, locale));
      } catch (err: any) {
        const errorMessage = err.message || text.toasts.deleteFailed;
        notify.error(errorMessage);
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
        await deleteAllMutation.mutateAsync();
        notify.success(text.toasts.deletedAll);
      } catch (err: any) {
        notify.error(err.message || text.toasts.deleteAllFailed);
      } finally {
        setConfirmAllOpen(false);
      }
      await listRefresh.refresh();
    });

  const handleDuplicate = (ids: string[]) =>
    listRefresh.run(async () => {
      try {
        await duplicateMutation.mutateAsync({
          target: 'subscriber',
          contact_ids: ids
        });
        notify.success(pluralText(text.toasts.duplicated, ids.length, locale));
        await listRefresh.refresh();
      } catch (err: any) {
        notify.error(err.message || text.toasts.duplicateFailed);
      }
    });

  // Handle state changes from SuperTable
  const handleStateChange = useCallback((state: { page: number; limit: number; search: string; sorting: { id: string; desc: boolean }[] }) => {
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
  }, [page, limit, searchQuery]);

  // Export handler: walk every page of the current query, reporting progress
  // so the export dialog can show "Fetched 3,000 of 12,400 rows".
  const handleExportRequest = useCallback(async ({
    onProgress,
  }: {
    onProgress?: (fetched: number, total: number) => void;
  }): Promise<Subscriber[]> => {
    const token = Cookies.get('access_token');
    if (!token) throw new Error('No authentication token');

    let allData: Subscriber[] = [];
    let currentPage = 1;
    let totalPages = 1;

    do {
      const result = await fetchSubscribers(
        token,
        currentPage,
        EXPORT_PAGE_SIZE,
        searchQuery || undefined,
        sortBy,
        sortOrder
      );

      const items = result?.data?.contacts || [];
      const total = result?.data?.total || 0;
      totalPages = Math.min(
        Math.ceil(total / EXPORT_PAGE_SIZE) || 1,
        EXPORT_MAX_PAGES
      );

      allData = [...allData, ...items];
      onProgress?.(allData.length, total);
      currentPage++;
    } while (currentPage <= totalPages);

    return allData;
  }, [searchQuery, sortBy, sortOrder]);

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      <PageHeader
        title={text.title}
        description={text.description}
        breadcrumbs={[
          { label: nav("Email Marketing"), href: "/email-marketing" },
          { label: nav("Subscribers") },
        ]}
        titleAction={tour.enabled && <TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />}
        actions={
          <>
            <AppButton
              data-tour="subscriber-history"
              variantStyle="outline"
              color="gray"
              onClick={handleOpenHistoryModal}
              startIcon={<History size={16} />}
              className="whitespace-nowrap"
            >
              {text.history}
            </AppButton>
            <AppButton
              data-tour="subscriber-import"
              variantStyle="outline"
              onClick={handleOpenImportModal}
              startIcon={<Upload size={16} />}
              className="whitespace-nowrap"
            >
              {text.import}
            </AppButton>
            <AppButton
              data-tour="subscriber-add"
              variantStyle="primary"
              onClick={handleOpenAddModal}
              startIcon={<Plus size={16} />}
              className="whitespace-nowrap"
            >
              {text.add}
            </AppButton>
            <IconButton
              // Its one item empties the list: in the guide only when there is something to delete.
              data-tour={hasSubscribers ? "subscriber-more" : undefined}
              aria-label={text.moreActions}
              aria-haspopup="true"
              onClick={(e) => setMoreAnchor(e.currentTarget)}
              size="small"
            >
              <MoreVertical size={18} />
            </IconButton>
            <Menu
              anchorEl={moreAnchor}
              open={Boolean(moreAnchor)}
              onClose={() => setMoreAnchor(null)}
            >
              <MenuItem
                onClick={() => {
                  setMoreAnchor(null);
                  setConfirmAllOpen(true);
                }}
                sx={{ color: 'error.main' }}
              >
                <ListItemIcon sx={{ color: 'error.main', minWidth: 32 }}>
                  <Trash2 size={16} />
                </ListItemIcon>
                <ListItemText primary={text.deleteAll} />
              </MenuItem>
            </Menu>
          </>
        }
      />

      <SubscribersTable
        subscribers={subscribers}
        isLoading={isLoading || listRefresh.isRefreshing}
        isFetching={isFetching}
        restartKey={listRefresh.restartKey}
        isError={isError}
        errorMessage={error instanceof Error ? error.message : undefined}
        onRetry={() => refetch()}
        totalCount={totalCount}
        onAdd={handleOpenAddModal}
        onEdit={handleOpenEditModal}
        onDeleteRequest={handleDeleteRequest}
        onDuplicate={handleDuplicate}
        onExportRequest={handleExportRequest as any}
        onStateChange={handleStateChange}
        onSuccess={handleSuccess}
        isDuplicating={duplicateMutation.isPending}
      />

      <AddSubscriberModal open={isAddModalOpen} onClose={handleCloseModals} onSuccess={handleSuccess} />
      <ImportFileModal view="subscribers" open={isImportModalOpen} onClose={handleCloseModals} onSuccess={handleImportSuccess} />
      <ImportHistoryModal
        open={isHistoryModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        view="subscribers"
        onDataChanged={() => void listRefresh.refreshAfterSave()}
      />
      {selectedSubscriber && (
        <EditSubscriberModal
          open={isEditModalOpen}
          onClose={handleCloseModals}
          subscriberData={selectedSubscriber}
          onSuccess={handleSuccess}
        />
      )}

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

      <ConfirmationPopup
        isOpen={confirmAllOpen}
        onClose={() => setConfirmAllOpen(false)}
        onConfirm={handleConfirmDeleteAll}
        title={text.deleteAllConfirm.title}
        description={richText(text.deleteAllConfirm.description, {
          warning: <strong>{text.deleteAllConfirm.warning}</strong>,
          all: <strong>{text.deleteAllConfirm.all}</strong>,
        })}
        confirmText={text.deleteAllConfirm.confirm}
        cancelText={text.deleteAllConfirm.cancel}
        variant="danger"
        isLoading={deleteAllMutation.isPending}
      />

      <PageTour tour={tour} text={t.tour.emailSubscribers} previews={EMAIL_SUBSCRIBER_PREVIEWS} />
    </div>
  );
}
