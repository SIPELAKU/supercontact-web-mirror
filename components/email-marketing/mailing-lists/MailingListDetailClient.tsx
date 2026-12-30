"use client";

import { useCallback, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Box, CircularProgress } from '@mui/material';
import Cookies from 'js-cookie';
import { Eye, History, Mail, Trash2, Upload, UserPlus } from 'lucide-react';

import AddSubscriberModal from '@/components/email-marketing/subscribers/modals/AddSubscriberModal';
import { ImportFileModal } from '@/components/import-history/ImportFileModal';
import { useImportDataChanged } from '@/lib/hooks/useImportDataChanged';
import ImportHistoryModal from '@/components/import-history/ImportHistoryModal';
import { SubscriberPreviewPopup } from '@/components/email-marketing/subscribers/SubscriberPreviewPopup';
import ViewCampaignStatsModal from '@/components/email-marketing/campaigns/modals/ViewCampaignStatsModal';
import { AppButton } from '@/components/ui/app-button';
import { AppTabs } from '@/components/ui/app-tabs';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';
import { EmptyState } from '@/components/ui/empty-state';
import PageHeader from '@/components/ui/page-header';
import { SuperTable } from '@/components/ui/super-table';
import {
  useBulkDeleteMailingListSubscribers,
  useDeleteAllMailingListSubscribers,
  useDeleteMailingListSubscriber,
  mailingListDetailKey,
  useMailingListCampaigns,
  useMailingListDetail,
} from '@/lib/hooks/useMailingLists';
import { markListsStale, useListRefresh } from '@/lib/hooks/useListRefresh';
import { useSalesChanged } from '@/lib/store/salesChanges';
import { fetchMailingListDetail } from '@/lib/api';
import { notify } from '@/lib/notifications';
import { Campaign, Subscriber } from '@/lib/types/email-marketing';
import { EXPORT_MAX_PAGES, EXPORT_PAGE_SIZE } from '@/lib/constants/export';
import { campaignColumns, subscriberColumns } from './detail-columns';
import { useT } from '@/lib/hooks/useT';
import { dateLocale, formatText, pluralText } from '@/lib/utils/language';
import { richText } from '@/lib/utils/richText';

type ListTab = 'subscribers' | 'campaigns';
const VALID_TABS: ListTab[] = ['subscribers', 'campaigns'];


// Rebuilding the URL from a template silently discards every OTHER query
// param - the table's own ?p / ?q / ?sort included - so switching tabs threw
// away the page and search the user had set. Merge instead of replace.
function withTab(pathname: string, current: URLSearchParams, tab: string) {
  const params = new URLSearchParams(current.toString());
  params.set("tab", tab);
  return `${pathname}?${params.toString()}`;
}

export default function MailingListDetailClient() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { t, language, nav } = useT();
  const text = t.emailLists.detail;
  const locale = dateLocale(language);
  const subscriberCols = useMemo(() => subscriberColumns(text.subscriberColumns), [text]);
  const campaignCols = useMemo(() => campaignColumns(text.campaignColumns, language), [text, language]);
  const listId = String(params.id);

  const [activeTab, setActiveTab] = useState<ListTab>(() => {
    const fromUrl = searchParams.get('tab') as ListTab | null;
    return fromUrl && VALID_TABS.includes(fromUrl) ? fromUrl : 'subscribers';
  });

  // Search is already debounced by SuperTable — no extra debounce layer here
  const [searchQuery, setSearchQuery] = useState('');
  const [subscriberPage, setSubscriberPage] = useState(0);
  const [subscriberRowsPerPage, setSubscriberRowsPerPage] = useState(10);
  const [campaignPage, setCampaignPage] = useState(0);
  const [campaignRowsPerPage, setCampaignRowsPerPage] = useState(10);

  const {
    data: mailingListData,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useMailingListDetail(
    listId,
    subscriberPage + 1,
    subscriberRowsPerPage,
    activeTab === 'subscribers' ? searchQuery : undefined
  );

  const {
    data: campaignsData,
    isLoading: isLoadingCampaigns,
    isFetching: isFetchingCampaigns,
    isError: isErrorCampaigns,
    error: errorCampaigns,
    refetch: refetchCampaigns,
  } = useMailingListCampaigns(
    listId,
    campaignPage + 1,
    campaignRowsPerPage,
    activeTab === 'campaigns' ? searchQuery : undefined,
    activeTab === 'campaigns'
  );

  // Loading state and batch-1 refresh around every write to this list's
  // subscribers. A plain refetch is not enough: the lazy table keeps the
  // batches it has loaded, so with more than one loaded a removed subscriber
  // stayed and a new one never showed until F5.
  const listRefresh = useListRefresh({
    batchIndex: subscriberPage,
    firstBatchKey: mailingListDetailKey(
      listId,
      1,
      subscriberRowsPerPage,
      activeTab === 'subscribers' ? searchQuery : undefined
    ),
  });
  // After an import, or a subscriber added here: the subscribers page and the
  // mailing lists counts refetch when next shown; this list refreshes now.
  const refreshListData = () => {
    markListsStale(queryClient, ['subscribers']);
    markListsStale(queryClient, ['mailing-lists']);
    void listRefresh.refreshAfterSave();
  };
  useImportDataChanged('subscribers', refreshListData);
  useSalesChanged(['mailing_list'], () => void listRefresh.refreshAfterSave(), listId);

  const deleteSubscriberMutation = useDeleteMailingListSubscriber();
  const bulkDeleteSubscriberMutation = useBulkDeleteMailingListSubscribers();
  const deleteAllSubscriberMutation = useDeleteAllMailingListSubscribers();

  // Modals
  const [showAddSubscriberModal, setShowAddSubscriberModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showImportHistoryModal, setShowImportHistoryModal] = useState(false);
  const [isViewModalOpen, setViewModalOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
  const [previewSubscriber, setPreviewSubscriber] = useState<Subscriber | null>(null);

  // Removal targets. `bulkTarget` holds both the ids and the table's own
  // clearSelection so the checkboxes actually reset after a successful delete.
  const [subscriberToDelete, setSubscriberToDelete] = useState<Subscriber | null>(null);
  const [bulkTarget, setBulkTarget] = useState<{
    ids: string[];
    clearSelection: () => void;
  } | null>(null);
  const [confirmAllOpen, setConfirmAllOpen] = useState(false);

  const mailingList = mailingListData?.data;
  const subscribers = mailingList?.subscribers?.contacts || [];
  const totalSubscribers = mailingList?.subscribers?.total || 0;
  const campaigns: Campaign[] = campaignsData?.data?.campaigns || [];
  const totalCampaigns = campaignsData?.data?.total || 0;

  const handleTabChange = (tab: ListTab) => {
    setActiveTab(tab);
    setSearchQuery('');
    // Written straight into the address (Next.js reads it back into
    // useSearchParams at once). A router.replace first waits for the server,
    // and meanwhile the table that opens with the tab wrote the address it
    // still saw (the old tab, or none): a reload opened the wrong tab.
    window.history.replaceState(null, "", withTab(`/email-marketing/mailing-lists/${listId}`, searchParams, tab));
  };

  const handleRemoveOne = () =>
    listRefresh.run(async () => {
      if (!subscriberToDelete) return;
      try {
        await deleteSubscriberMutation.mutateAsync({
          mailingListId: listId,
          subscriberId: subscriberToDelete.id,
        });
        notify.success(text.toasts.removed);
      } catch (err: any) {
        notify.error(err.message || text.toasts.removeFailed);
      } finally {
        setSubscriberToDelete(null);
      }
      // After the popup has closed, so it does not wait on the list.
      await listRefresh.refresh();
    });

  const handleRemoveBulk = () =>
    listRefresh.run(async () => {
      if (!bulkTarget) return;
      try {
        await bulkDeleteSubscriberMutation.mutateAsync({
          mailingListId: listId,
          contactIds: bulkTarget.ids,
        });
        notify.success(pluralText(text.toasts.removedMany, bulkTarget.ids.length, locale));
        bulkTarget.clearSelection();
      } catch (err: any) {
        notify.error(err.message || text.toasts.removeManyFailed);
      } finally {
        setBulkTarget(null);
      }
      await listRefresh.refresh();
    });

  const handleConfirmDeleteAll = () =>
    listRefresh.run(async () => {
      try {
        await deleteAllSubscriberMutation.mutateAsync(listId);
        notify.success(text.toasts.removedAll);
      } catch (err: any) {
        notify.error(err.message || text.toasts.removeAllFailed);
      } finally {
        setConfirmAllOpen(false);
      }
      await listRefresh.refresh();
    });

  const handleExportSubscribers = useCallback(
    async ({ onProgress }: { onProgress?: (fetched: number, total: number) => void }) => {
      const token = Cookies.get('access_token');
      if (!token) return [];
      let allData: Subscriber[] = [];
      let currentPage = 1;
      let totalPages = 1;
      do {
        const res = await fetchMailingListDetail(
          token,
          listId,
          currentPage,
          EXPORT_PAGE_SIZE,
          searchQuery || undefined
        );
        const chunk = res?.data?.subscribers?.contacts || [];
        const total = res?.data?.subscribers?.total || 0;
        allData = [...allData, ...chunk];
        totalPages = Math.min(Math.ceil(total / EXPORT_PAGE_SIZE) || 1, EXPORT_MAX_PAGES);
        onProgress?.(allData.length, total);
        currentPage++;
      } while (currentPage <= totalPages);
      return allData;
    },
    [listId, searchQuery]
  );

  if (error && !mailingListData) {
    return (
      <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
        <PageHeader
          title={text.fallbackTitle}
          breadcrumbs={[
            { label: nav('Email Marketing'), href: '/email-marketing' },
            { label: nav('Mailing Lists'), href: '/email-marketing/mailing-lists' },
          ]}
        />
        <EmptyState
          icon={Mail}
          title={text.loadFailedTitle}
          description={text.loadFailedDescription}
          action={{
            label: text.back,
            onClick: () => router.push('/email-marketing/mailing-lists'),
          }}
        />
      </div>
    );
  }

  if (isLoading && !mailingListData) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!mailingList) return null;

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      {/* One heading, not three. This page used to render PageHeader with the
          list name, then a "Back to Mailing Lists" button, then an <h5> with
          the same name again plus a chip labelled in Indonesian ("Kontak") in
          an English-only app. The breadcrumb is the way back. */}
      <PageHeader
        title={mailingList.name}
        description={pluralText(text.subscriberCount, mailingList.subscriber_count ?? 0, locale)}
        breadcrumbs={[
          { label: nav('Email Marketing'), href: '/email-marketing' },
          { label: nav('Mailing Lists'), href: '/email-marketing/mailing-lists' },
          { label: mailingList.name },
        ]}
        backHref="/email-marketing/mailing-lists"
        backLabel={text.back}
        actions={
          activeTab === 'subscribers' ? (
            <>
              <AppButton
                variantStyle="outline"
                color="gray"
                startIcon={<History size={16} />}
                onClick={() => setShowImportHistoryModal(true)}
              >
                {text.history}
              </AppButton>
              <AppButton
                variantStyle="outline"
                startIcon={<Upload size={16} />}
                onClick={() => setShowImportModal(true)}
              >
                {text.import}
              </AppButton>
              <AppButton
                variantStyle="primary"
                startIcon={<UserPlus size={16} />}
                onClick={() => setShowAddSubscriberModal(true)}
              >
                {text.addSubscriber}
              </AppButton>
            </>
          ) : undefined
        }
      />

      <AppTabs<ListTab>
        value={activeTab}
        onChange={handleTabChange}
        tabs={[
          { value: 'subscribers', label: text.tabs.subscribers },
          { value: 'campaigns', label: text.tabs.campaigns },
        ]}
      />

      {activeTab === 'subscribers' && (
        <SuperTable<Subscriber>
          entityLabel={text.subscriberEntity}
          searchPlaceholder={text.searchSubscribers}
          tableId="mailing-list-subscribers-table"
          urlKey="subs"
          exportFileName={`${mailingList.name} Subscribers`}
          data={subscribers}
          columns={subscriberCols}
          getRowId={(row) => row.id}
          isLoading={isLoading || listRefresh.isRefreshing}
          isFetching={isFetching}
          restartKey={listRefresh.restartKey}
          isError={!!error}
          errorMessage={error instanceof Error ? error.message : undefined}
          onRetry={() => refetch()}
          renderEmptyState={() => (
            <EmptyState
              icon={UserPlus}
              title={text.emptySubscribersTitle}
              description={text.emptySubscribersDescription}
              action={{
                label: text.addSubscriber,
                onClick: () => setShowAddSubscriberModal(true),
                icon: <UserPlus size={16} />,
              }}
            />
          )}
          rowCount={totalSubscribers}
          manualPagination={true}
          manualFiltering={true}
          onStateChange={(state) => {
            const searchChanged =
              state.globalFilter !== undefined && state.globalFilter !== searchQuery;
            if (searchChanged) {
              setSearchQuery(state.globalFilter);
              setSubscriberPage(0);
              setSubscriberRowsPerPage(state.pagination?.pageSize ?? subscriberRowsPerPage);
            } else if (state.pagination) {
              setSubscriberPage(state.pagination.pageIndex);
              setSubscriberRowsPerPage(state.pagination.pageSize);
            }
          }}
          onExportRequest={handleExportSubscribers as any}
          features={{
            globalFilter: true,
            // The detail endpoint takes page/limit/search only, so a sort arrow
            // here could reorder no more than the ten visible rows.
            sorting: false,
            columnFilters: false,
            rowSelection: 'multi',
            pagination: true,
            columnVisibility: true,
            densityToggle: true,
            fullScreenToggle: true,
            urlSync: true,
            export: { excel: true, csv: true },
          }}
          // Preview stays: this tab has no subscriber detail route, so the
          // popup is the only way to read a member from here.
          rowActions={[
            {
              id: 'preview',
              label: text.actions.preview,
              icon: <Eye size={16} />,
              onClick: (row) => setPreviewSubscriber(row),
            },
            {
              id: 'remove',
              label: text.actions.remove,
              icon: <Trash2 size={16} />,
              destructive: true,
              onClick: (row) => setSubscriberToDelete(row),
            },
          ]}
          renderBulkActions={({ selectedRows, clearSelection }) => (
            <div className="flex gap-2 items-center flex-wrap">
              <AppButton
                variantStyle="danger"
                startIcon={<Trash2 size={16} />}
                onClick={() =>
                  // selectedRows are already row.original objects. The old code
                  // read `r.original.id` off them, which threw inside an
                  // un-awaited async handler — an unhandled rejection, so the
                  // button silently did nothing at all.
                  setBulkTarget({
                    ids: (selectedRows as Subscriber[]).map((r) => r.id),
                    clearSelection,
                  })
                }
              >
                {formatText(text.bulk.remove, { count: selectedRows.length })}
              </AppButton>
              <AppButton
                variantStyle="soft"
                color="danger"
                startIcon={<Trash2 size={16} />}
                onClick={() => setConfirmAllOpen(true)}
              >
                {text.bulk.removeAll}
              </AppButton>
            </div>
          )}
        />
      )}

      {activeTab === 'campaigns' && (
        <SuperTable<Campaign>
          tableId="mailing-list-campaigns-table"
          urlKey="camp"
          exportFileName={`${mailingList.name} Campaigns`}
          data={campaigns}
          columns={campaignCols}
          getRowId={(row) => row.id}
          isLoading={isLoadingCampaigns}
          isFetching={isFetchingCampaigns}
          isError={isErrorCampaigns}
          errorMessage={errorCampaigns instanceof Error ? errorCampaigns.message : undefined}
          onRetry={() => refetchCampaigns()}
          renderEmptyState={() => (
            <EmptyState
              icon={Mail}
              title={text.emptyCampaignsTitle}
              description={text.emptyCampaignsDescription}
            />
          )}
          rowCount={totalCampaigns}
          manualPagination={true}
          manualFiltering={true}
          onStateChange={(state) => {
            const searchChanged =
              state.globalFilter !== undefined && state.globalFilter !== searchQuery;
            if (searchChanged) {
              setSearchQuery(state.globalFilter);
              setCampaignPage(0);
              setCampaignRowsPerPage(state.pagination?.pageSize ?? campaignRowsPerPage);
            } else if (state.pagination) {
              setCampaignPage(state.pagination.pageIndex);
              setCampaignRowsPerPage(state.pagination.pageSize);
            }
          }}
          features={{
            globalFilter: true,
            // Same reason as the subscribers tab: this endpoint has no sort
            // params, so an arrow would only sort the current page.
            sorting: false,
            columnFilters: false,
            pagination: true,
            columnVisibility: true,
            densityToggle: true,
            fullScreenToggle: true,
            urlSync: true,
          }}
          rowActions={[
            {
              id: 'view-stats',
              label: text.actions.viewStats,
              icon: <Eye size={16} />,
              onClick: (row) => {
                setSelectedCampaign(row);
                setViewModalOpen(true);
              },
            },
          ]}
        />
      )}

      <AddSubscriberModal
        open={showAddSubscriberModal}
        onClose={() => setShowAddSubscriberModal(false)}
        onSuccess={() => {
          setShowAddSubscriberModal(false);
          void listRefresh.refreshAfterSave();
        }}
        defaultList={mailingList}
      />

      <ImportFileModal
        view="mailing_list"
        groupIds={[listId]}
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        // The import runs in the background; History polls the job and
        // invalidates this list when it completes.
        onSuccess={() => {
          setShowImportModal(false);
          setShowImportHistoryModal(true);
        }}
      />

      <ImportHistoryModal
        open={showImportHistoryModal}
        onClose={() => setShowImportHistoryModal(false)}
        view="mailing_list"
        mailingListIds={[listId]}
        onDataChanged={refreshListData}
      />

      <ConfirmationPopup
        isOpen={Boolean(subscriberToDelete)}
        onClose={() => {
          if (!deleteSubscriberMutation.isPending) setSubscriberToDelete(null);
        }}
        onConfirm={handleRemoveOne}
        title={text.removeOne.title}
        description={richText(text.removeOne.description, {
          email: <strong>{subscriberToDelete?.email}</strong>,
        })}
        confirmText={text.remove}
        cancelText={text.cancel}
        variant="danger"
        isLoading={deleteSubscriberMutation.isPending}
      />

      <ConfirmationPopup
        isOpen={Boolean(bulkTarget)}
        onClose={() => {
          if (!bulkDeleteSubscriberMutation.isPending) setBulkTarget(null);
        }}
        onConfirm={handleRemoveBulk}
        title={text.removeMany.title}
        description={richText(
          (bulkTarget?.ids.length ?? 0) === 1 ? text.removeMany.description.one : text.removeMany.description.other,
          { count: <strong>{(bulkTarget?.ids.length ?? 0).toLocaleString(locale)}</strong> },
        )}
        confirmText={text.remove}
        cancelText={text.cancel}
        variant="danger"
        isLoading={bulkDeleteSubscriberMutation.isPending}
      />

      <ViewCampaignStatsModal
        open={isViewModalOpen}
        onClose={() => {
          setViewModalOpen(false);
          setSelectedCampaign(null);
        }}
        campaign={selectedCampaign}
      />

      <SubscriberPreviewPopup
        subscriber={previewSubscriber}
        onClose={() => setPreviewSubscriber(null)}
      />

      <ConfirmationPopup
        isOpen={confirmAllOpen}
        onClose={() => setConfirmAllOpen(false)}
        onConfirm={handleConfirmDeleteAll}
        title={text.removeAll.title}
        description={richText(text.removeAll.description, {
          warning: <strong>{text.removeAll.warning}</strong>,
          all: <strong>{text.removeAll.all}</strong>,
        })}
        confirmText={text.removeAll.confirm}
        cancelText={text.cancel}
        variant="danger"
        isLoading={deleteAllSubscriberMutation.isPending}
      />
    </div>
  );
}
