"use client";

import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import Cookies from 'js-cookie';
import { notify } from '@/lib/notifications';

import MailingListsTable from '@/components/email-marketing/mailing-lists/MailingListsTable';
import AddMailingListModal from '@/components/email-marketing/mailing-lists/modals/AddMailingListModal';
import EditMailingListModal from '@/components/email-marketing/mailing-lists/modals/EditMailingListModal';
import { PageTour } from '@/components/tour/PageTour';
import { TourButton } from '@/components/tour/TourButton';
import { EMAIL_MAILING_LIST_PREVIEWS } from '@/components/tour/previews/MailingListPreviews';
import PageHeader from '@/components/ui/page-header';
import type { SuperTableState } from '@/components/ui/super-table';
import { fetchMailingLists } from '@/lib/api';
import { mailingListsKey, useDeleteMailingList, useMailingLists } from '@/lib/hooks/useMailingLists';
import { useListRefresh } from '@/lib/hooks/useListRefresh';
import { usePageTour } from '@/lib/hooks/usePageTour';
import { EMAIL_MAILING_LIST_EMPTY_TOUR, EMAIL_MAILING_LIST_TOUR } from '@/lib/tours/emailMailingLists';
import { useSalesChanged } from '@/lib/store/salesChanges';
import { MailingList } from '@/lib/types/email-marketing';
import { AppButton } from '@/components/ui/app-button';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';
import { EXPORT_MAX_PAGES, EXPORT_PAGE_SIZE } from '@/lib/constants/export';
import { useT } from '@/lib/hooks/useT';
import { formatText } from '@/lib/utils/language';

export default function MailingListsClient() {
  const { t, nav } = useT();
  const text = t.emailLists;
  const [isAddModalOpen, setAddModalOpen] = useState(false);
  const [isEditModalOpen, setEditModalOpen] = useState(false);
  const [selectedList, setSelectedList] = useState<MailingList | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [listToDelete, setListToDelete] = useState<MailingList | null>(null);

  const deleteMutation = useDeleteMailingList();

  const [tableState, setTableState] = useState({
    pageIndex: 0,
    pageSize: 25,
    globalFilter: '',
    sorting: [] as { id: string; desc: boolean }[],
  });

  const sort = tableState.sorting[0];
  const sortBy = sort?.id;
  const sortOrder: 'asc' | 'desc' | undefined = sort ? (sort.desc ? 'desc' : 'asc') : undefined;

  const { data, isLoading, isFetching, isError, error, refetch } = useMailingLists(
    tableState.pageIndex + 1,
    tableState.pageSize,
    tableState.globalFilter,
    sortBy,
    sortOrder
  );

  const lists = data?.data?.mailing_lists || [];
  const totalCount = data?.data?.total || 0;

  // The guide waits for the list, so it counts the rows the table shows.
  const hasLoaded = data !== undefined && !isLoading && !isError;
  const tour = usePageTour(lists.length === 0 ? EMAIL_MAILING_LIST_EMPTY_TOUR : EMAIL_MAILING_LIST_TOUR, { ready: hasLoaded });

  // Loading state and batch-1 refresh around every write on this page. A
  // plain refetch is not enough: the lazy table keeps a batch whose row count
  // and first and last ids did not change, so a renamed list never showed.
  const listRefresh = useListRefresh({
    batchIndex: tableState.pageIndex,
    firstBatchKey: mailingListsKey(1, tableState.pageSize, tableState.globalFilter, sortBy, sortOrder),
  });
  useSalesChanged(['mailing_list'], () => void listRefresh.refreshAfterSave());

  useEffect(() => {
    if (isError && error) {
      notify.error(text.fetchFailed);
    }
    // Only a new error shows the toast; a language change does not repeat it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isError, error]);

  const handleStateChange = useCallback((state: SuperTableState) => {
    setTableState((prev) => {
      const searchChanged = state.globalFilter !== prev.globalFilter;
      const sizeChanged = state.pagination.pageSize !== prev.pageSize;
      return {
        // manualPagination turns off TanStack's autoResetPageIndex, so this
        // reset has to be explicit — otherwise searching from page 4 asks
        // for page 4 of the filtered result and shows an empty table.
        pageIndex: searchChanged || sizeChanged ? 0 : state.pagination.pageIndex,
        pageSize: state.pagination.pageSize,
        globalFilter: state.globalFilter,
        sorting: state.sorting || [],
      };
    });
  }, []);

  const handleExportRequest = useCallback(
    async ({ onProgress }: { onProgress?: (fetched: number, total: number) => void }) => {
      const token = Cookies.get('access_token');
      if (!token) return [];
      let allData: MailingList[] = [];
      let currentPage = 1;
      let totalPages = 1;
      do {
        const res = await fetchMailingLists(
          token,
          currentPage,
          EXPORT_PAGE_SIZE,
          tableState.globalFilter,
          sortBy,
          sortOrder
        );
        allData = [...allData, ...(res?.data?.mailing_lists || [])];
        totalPages = Math.min(res?.data?.total_pages || 1, EXPORT_MAX_PAGES);
        onProgress?.(allData.length, res?.data?.total || allData.length);
        currentPage++;
      } while (currentPage <= totalPages);
      return allData;
    },
    [tableState.globalFilter, sortBy, sortOrder]
  );

  const handleOpenAddModal = () => setAddModalOpen(true);
  const handleCloseModals = () => {
    setAddModalOpen(false);
    setEditModalOpen(false);
    setSelectedList(null);
  };

  // Add and Edit save inside their modals and call this afterwards.
  const handleSuccess = () => {
    handleCloseModals();
    void listRefresh.refreshAfterSave();
  };

  const handleEdit = (list: MailingList) => {
    setSelectedList(list);
    setEditModalOpen(true);
  };

  const handleDeleteRequest = (list: MailingList) => {
    setListToDelete(list);
    setConfirmOpen(true);
  };

  const handleConfirmDelete = () =>
    listRefresh.run(async () => {
      if (!listToDelete) return;

      try {
        await deleteMutation.mutateAsync(listToDelete.id);
        notify.success(formatText(text.toasts.deleted, { name: listToDelete.name }));
      } catch (err: any) {
        notify.error(err.message || text.toasts.deleteFailed);
      } finally {
        setConfirmOpen(false);
        setListToDelete(null);
      }
      // After the popup has closed, so it does not wait on the list.
      await listRefresh.refresh();
    });

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      {/* One header. This page used to render PageHeader and then a second
          <Typography component="h1">Mailing Lists</Typography> right below it —
          two <h1> elements saying the same thing — and then wrapped the table
          in an extra <Card>, giving a bordered box inside SuperTable's own
          bordered Paper. */}
      <PageHeader
        title={text.title}
        titleAction={tour.enabled && <TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />}
        description={text.description}
        breadcrumbs={[
          { label: nav("Email Marketing"), href: "/email-marketing" },
          { label: nav("Mailing Lists") },
        ]}
        actions={
          <AppButton
            data-tour="mailing-list-add"
            variantStyle="primary"
            startIcon={<Plus size={16} />}
            onClick={handleOpenAddModal}
          >
            {text.add}
          </AppButton>
        }
      />

      <MailingListsTable
        lists={lists}
        totalCount={totalCount}
        isLoading={isLoading || listRefresh.isRefreshing}
        isFetching={isFetching}
        isError={isError}
        onRetry={() => refetch()}
        restartKey={listRefresh.restartKey}
        onStateChange={handleStateChange}
        onExportRequest={handleExportRequest}
        onAdd={handleOpenAddModal}
        onEdit={handleEdit}
        onDeleteRequest={handleDeleteRequest}
      />

      <AddMailingListModal open={isAddModalOpen} onClose={handleCloseModals} onSuccess={handleSuccess} />

      <EditMailingListModal
        open={isEditModalOpen}
        onClose={handleCloseModals}
        onSuccess={handleSuccess}
        mailingList={selectedList}
      />

      <ConfirmationPopup
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        title={text.deleteConfirm.title}
        description={formatText(text.deleteConfirm.description, { name: listToDelete?.name ?? '' })}
        confirmText={text.deleteConfirm.confirm}
        cancelText={text.deleteConfirm.cancel}
        variant="danger"
        isLoading={deleteMutation.isPending}
      />

      <PageTour tour={tour} text={t.tour.emailMailingLists} previews={EMAIL_MAILING_LIST_PREVIEWS} />
    </div>
  );
}
