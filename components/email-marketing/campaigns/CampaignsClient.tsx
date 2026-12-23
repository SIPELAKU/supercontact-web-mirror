"use client";

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { notify } from '@/lib/notifications';
import { handleError } from '@/lib/utils/errorHandler';
import { useAuth } from '@/lib/context/AuthContext';
import { SuperTableState } from '@/components/ui/super-table';
import { Plus } from 'lucide-react';
import { AppButton } from '@/components/ui/app-button';

import CampaignsTable from '@/components/email-marketing/campaigns/CampaignsTable';
import ViewCampaignStatsModal from '@/components/email-marketing/campaigns/modals/ViewCampaignStatsModal';
import PageHeader from '@/components/ui/page-header';
import { PageTour } from '@/components/tour/PageTour';
import { TourButton } from '@/components/tour/TourButton';
import { EMAIL_CAMPAIGN_PREVIEWS } from '@/components/tour/previews/CampaignPreviews';
import { usePageTour } from '@/lib/hooks/usePageTour';
import { EMAIL_CAMPAIGN_EMPTY_TOUR, EMAIL_CAMPAIGN_TOUR } from '@/lib/tours/emailCampaigns';
import { campaignsKey, useDeleteCampaign, useCampaigns, useDuplicateCampaigns, useUpdateCampaign } from '@/lib/hooks/useCampaigns';
import { useListRefresh } from '@/lib/hooks/useListRefresh';
import { useSalesChanged } from '@/lib/store/salesChanges';
import { fetchCampaigns } from '@/lib/api';
import { Campaign } from '@/lib/types/email-marketing';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';
import {
  canDeleteCampaign,
  deletingLosesHistory,
} from '@/lib/constants/campaign-status';
import { EXPORT_MAX_PAGES, EXPORT_PAGE_SIZE } from '@/lib/constants/export';
import { useT } from '@/lib/hooks/useT';
import { dateLocale, formatText, pluralText } from '@/lib/utils/language';
import { richText } from '@/lib/utils/richText';

export default function CampaignsClient() {
  const router = useRouter();
  const { t, language, nav } = useT();
  const text = t.emailCampaigns;
  const locale = dateLocale(language);
  const [isViewModalOpen, setViewModalOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [campaignToDelete, setCampaignToDelete] = useState<Campaign | null>(null);

  const { token } = useAuth();
  const deleteMutation = useDeleteCampaign();
  const duplicateMutation = useDuplicateCampaigns();
  const updateMutation = useUpdateCampaign();
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [isBulkDuplicating, setIsBulkDuplicating] = useState(false);
  const [resendingCampaignId, setResendingCampaignId] = useState<string | null>(null);
  const [stoppingCampaignId, setStoppingCampaignId] = useState<string | null>(null);

  // Everything the campaigns query is keyed on, in one object that SuperTable
  // fills in. There is no page-owned diffing left: SuperTable already resets
  // to the first batch when the search, sort or filter changes.
  const [tableState, setTableState] = useState({
    pageIndex: 0,
    pageSize: 25,
    globalFilter: "",
    sorting: [] as { id: string; desc: boolean }[],
    status: undefined as string | undefined,
  });
  // Status is declared on the table (`filters`), so SuperTable owns both the
  // control and the `?f=status:Draft` in the URL. This page used to keep its
  // own `?status=` param, its own popover, and its own "also delete ?p= so we
  // land on page 1" rule - three things that had to agree with SuperTable and
  // silently would not if either side changed.
  const handleTableStateChange = (state: SuperTableState) => {
    setTableState({
      pageIndex: state.pagination.pageIndex,
      pageSize: state.pagination.pageSize,
      globalFilter: state.globalFilter,
      sorting: state.sorting || [],
      // The API takes one CampaignStatus, not a list.
      status: (state.filters.status as string) || undefined,
    });
  };

  const pageParam = tableState.pageIndex + 1; // Backend 1-indexed
  const limitParam = tableState.pageSize;
  const searchParam = tableState.globalFilter || "";
  const statusParam = tableState.status;

  // Server-side sorting (sort_by/sort_order contract)
  const sortParam = tableState.sorting[0];
  const sortByParam = sortParam?.id;
  const sortOrderParam: 'asc' | 'desc' | undefined = sortParam
    ? (sortParam.desc ? 'desc' : 'asc')
    : undefined;

  const {
    data: campaignsResponse,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useCampaigns(pageParam, limitParam, searchParam, statusParam, sortByParam, sortOrderParam);

  const campaigns = campaignsResponse?.data?.campaigns || [];
  const totalCount = campaignsResponse?.data?.total || 0;

  const hasLoaded = campaignsResponse !== undefined && !isLoading && !isError;
  const tour = usePageTour(campaigns.length === 0 ? EMAIL_CAMPAIGN_EMPTY_TOUR : EMAIL_CAMPAIGN_TOUR, { ready: hasLoaded });

  // Loading state and batch-1 refresh around every write on this page. A
  // plain refetch is not enough: the lazy table keeps a batch whose row count
  // and first and last ids did not change, so a stopped campaign still read
  // "In Queue" - with Delete locked - until F5.
  const listRefresh = useListRefresh({
    batchIndex: tableState.pageIndex,
    firstBatchKey: campaignsKey(1, limitParam, searchParam, statusParam, sortByParam, sortOrderParam),
  });
  useSalesChanged(['campaign'], () => void listRefresh.refreshAfterSave());

  const handleExportRequest = useCallback(
    async ({ onProgress }: { onProgress?: (fetched: number, total: number) => void }): Promise<Campaign[]> => {
      if (!token) throw new Error("No authorization token");
      let allData: Campaign[] = [];
      let currentPage = 1;
      let totalPages = 1;

      do {
        const resp = await fetchCampaigns(
          token,
          currentPage,
          EXPORT_PAGE_SIZE,
          searchParam,
          statusParam,
          sortByParam,
          sortOrderParam
        );
        if (!resp.success) throw new Error("Failed to fetch page data for export");

        allData = [...allData, ...resp.data.campaigns];
        totalPages = Math.min(
          Math.ceil(resp.data.total / EXPORT_PAGE_SIZE) || 1,
          EXPORT_MAX_PAGES
        );
        onProgress?.(allData.length, resp.data.total);
        currentPage++;
      } while (currentPage <= totalPages);

      return allData;
    },
    [token, searchParam, statusParam, sortByParam, sortOrderParam]
  );

  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<{
    campaigns: Campaign[];
    clearSelection: () => void;
  } | null>(null);

  const handleBulkDelete = (selectedCampaigns: Campaign[], clearSelection: () => void) => {
    setBulkDeleteTarget({ campaigns: selectedCampaigns, clearSelection });
  };

  // Skips follow the API's rule (In Queue / Processing must be stopped first),
  // not the old ['Draft'] allow-list which silently skipped Sent, Failed and
  // Stopped campaigns the server would happily have deleted.
  const bulkDeletable = bulkDeleteTarget?.campaigns.filter((c) => canDeleteCampaign(c.status)) ?? [];
  const bulkSkipped = bulkDeleteTarget?.campaigns.filter((c) => !canDeleteCampaign(c.status)) ?? [];

  const performBulkDelete = () => listRefresh.run(async () => {
    if (!bulkDeleteTarget) return;
    const { clearSelection } = bulkDeleteTarget;
    setIsBulkDeleting(true);
    let successCount = 0;
    let failCount = 0;

    for (const campaign of bulkDeletable) {
      try {
        await deleteMutation.mutateAsync(campaign.id);
        successCount++;
      } catch {
        failCount++;
      }
    }

    setIsBulkDeleting(false);
    setBulkDeleteTarget(null);
    clearSelection();

    if (successCount > 0) notify.success(pluralText(text.toasts.deletedMany, successCount, locale));
    if (failCount > 0) notify.error(pluralText(text.toasts.deleteManyFailed, failCount, locale));
    if (bulkSkipped.length > 0) {
      notify.warning(pluralText(text.toasts.skipped, bulkSkipped.length, locale), {
        description: bulkSkipped.map((c) => `${c.subject} (${c.status})`).join(', '),
      });
    }
    await listRefresh.refresh();
  });

  const handleDuplicate = (campaign: Campaign) =>
    listRefresh.run(async () => {
      try {
        await duplicateMutation.mutateAsync([campaign.id]);
        notify.success(formatText(text.toasts.duplicated, { name: campaign.subject }));
        await listRefresh.refresh();
      } catch (err: any) {
        notify.error(handleError(err, "Duplicate Campaign", text.toasts.duplicateFailed));
      }
    });

  // Resend and Stop change the status of a row in place, so the list has to
  // start over (`restart`) for the new status to show.
  const handleResend = (campaign: Campaign) =>
    listRefresh.run(async () => {
      setResendingCampaignId(campaign.id);
      try {
        await updateMutation.mutateAsync({ campaignId: campaign.id, data: { action: 'send' } });
        notify.success(formatText(text.toasts.resendQueued, { name: campaign.subject }));
        await listRefresh.refresh({ restart: true });
      } catch (err: any) {
        notify.error(handleError(err, "Resend Campaign", text.toasts.resendFailed));
      } finally {
        setResendingCampaignId(null);
      }
    });

  // The API has supported `action: 'stop'` all along and the type was already
  // declared in the frontend, but nothing ever called it — so an In Queue
  // campaign could neither be stopped nor deleted (deletion requires stopping
  // first), leaving no way out but waiting for the send to finish.
  const handleStop = (campaign: Campaign) =>
    listRefresh.run(async () => {
      setStoppingCampaignId(campaign.id);
      try {
        await updateMutation.mutateAsync({ campaignId: campaign.id, data: { action: 'stop' } });
        notify.success(formatText(text.toasts.stopped, { name: campaign.subject }));
        await listRefresh.refresh({ restart: true });
      } catch (err: any) {
        notify.error(handleError(err, "Stop Campaign", text.toasts.stopFailed));
      } finally {
        setStoppingCampaignId(null);
      }
    });

  const handleBulkDuplicate = (selectedCampaigns: Campaign[], clearSelection: () => void) =>
    listRefresh.run(async () => {
      setIsBulkDuplicating(true);
      try {
        await duplicateMutation.mutateAsync(selectedCampaigns.map((c) => c.id));
        notify.success(pluralText(text.toasts.duplicatedMany, selectedCampaigns.length, locale));
        clearSelection();
        await listRefresh.refresh();
      } catch (err: any) {
        notify.error(handleError(err, "Bulk Duplicate Campaigns", text.toasts.duplicateFailed));
      } finally {
        setIsBulkDuplicating(false);
      }
    });

  const handleAdd = () => router.push('/email-marketing/campaigns/new');
  const handleEdit = (campaign: Campaign) =>
    router.push(`/email-marketing/campaigns/${campaign.id}/edit`);

  // The record now has a page of its own, so this navigates instead of
  // opening a dialog. A Draft has no statistics to read; that page sends it
  // straight to the composer.
  const handleView = (campaign: Campaign) =>
    router.push(`/email-marketing/campaigns/${campaign.id}`);

  const handleDeleteRequest = (campaign: Campaign) => {
    setCampaignToDelete(campaign);
    setConfirmOpen(true);
  };

  const handleConfirmDelete = () =>
    listRefresh.run(async () => {
      if (!campaignToDelete) return;
      try {
        await deleteMutation.mutateAsync(campaignToDelete.id);
        notify.success(formatText(text.toasts.deleted, { name: campaignToDelete.subject }));
      } catch (err: any) {
        notify.error(err.message || text.toasts.deleteFailed);
      } finally {
        setConfirmOpen(false);
        setCampaignToDelete(null);
      }
      // After the popup has closed, so it does not wait on the list.
      await listRefresh.refresh();
    });

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      <PageHeader
        title={text.title}
        description={text.description}
        titleAction={tour.enabled && <TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />}
        breadcrumbs={[
          { label: nav("Email Marketing"), href: "/email-marketing" },
          { label: nav("Campaigns") },
        ]}
        actions={
          <AppButton data-tour="campaign-add" variantStyle="primary" onClick={handleAdd} startIcon={<Plus size={16} />}>
            {text.add}
          </AppButton>
        }
      />

      <CampaignsTable
        activeFilterSummary={statusParam}
        activeSearch={searchParam}
        onClearFilters={() => setTableState((prev) => ({ ...prev, status: undefined, pageIndex: 0 }))}
        campaigns={campaigns}
        isLoading={isLoading || listRefresh.isRefreshing}
        isFetching={isFetching}
        isError={isError}
        errorMessage={isError && error ? handleError(error, "Fetch Campaigns", text.toasts.loadFailed) : undefined}
        onRetry={() => refetch()}
        onAdd={handleAdd}
        rowCount={totalCount}
        onStateChange={handleTableStateChange}
        onExportRequest={handleExportRequest as any}
        resetPageKey={statusParam ?? ''}
        restartKey={listRefresh.restartKey}
        onEdit={handleEdit}
        onDelete={handleDeleteRequest}
        onView={handleView}
        onDuplicate={handleDuplicate}
        onResend={handleResend}
        onStop={handleStop}
        resendingCampaignId={resendingCampaignId}
        stoppingCampaignId={stoppingCampaignId}
        onBulkDelete={handleBulkDelete}
        onBulkDuplicate={handleBulkDuplicate}
        isBulkDeleting={isBulkDeleting}
        isBulkDuplicating={isBulkDuplicating}
      />

      <ViewCampaignStatsModal
        open={isViewModalOpen}
        onClose={() => {
          setViewModalOpen(false);
          setSelectedCampaign(null);
        }}
        campaign={selectedCampaign}
        onResend={handleResend}
        isResending={!!selectedCampaign && resendingCampaignId === selectedCampaign.id}
      />

      <ConfirmationPopup
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmDelete}
        title={text.deleteConfirm.title}
        description={richText(
          campaignToDelete && deletingLosesHistory(campaignToDelete.status)
            ? text.deleteConfirm.sent
            : text.deleteConfirm.notSent,
          { subject: <strong>&quot;{campaignToDelete?.subject}&quot;</strong> }
        )}
        confirmText={text.deleteConfirm.confirm}
        cancelText={text.deleteConfirm.cancel}
        variant="danger"
        isLoading={deleteMutation.isPending}
      />

      <ConfirmationPopup
        isOpen={!!bulkDeleteTarget}
        onClose={() => setBulkDeleteTarget(null)}
        onConfirm={performBulkDelete}
        title={pluralText(text.bulkDeleteConfirm.title, bulkDeletable.length, locale)}
        description={
          <>
            {bulkDeletable.some((c) => deletingLosesHistory(c.status)) && (
              <>{text.bulkDeleteConfirm.losesHistory}{" "}</>
            )}
            {bulkSkipped.length > 0 && (
              <>{pluralText(text.bulkDeleteConfirm.skipped, bulkSkipped.length, locale)}{" "}</>
            )}
            {text.bulkDeleteConfirm.cannotUndo}
          </>
        }
        confirmText={text.deleteConfirm.confirm}
        cancelText={text.deleteConfirm.cancel}
        variant="danger"
        isLoading={isBulkDeleting}
      />

      <PageTour tour={tour} text={t.tour.emailCampaigns} previews={EMAIL_CAMPAIGN_PREVIEWS} />
    </div>
  );
}
