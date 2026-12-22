// components/whatsapp-marketing/templates/BroadcastTemplatesClient.tsx
"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Box, Typography } from '@mui/material';

import PageHeader from '@/components/ui/page-header';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';
import { notify } from '@/lib/notifications';
import {
  broadcastTemplatesKey,
  useBroadcastTemplates,
  useDuplicateBroadcastTemplates,
  useDeleteBroadcastTemplate,
  useBulkDeleteBroadcastTemplates,
} from '@/lib/hooks/useBroadcastTemplates';
import { useAccounts } from '@/lib/hooks/useOmnichannel';
import { useListRefresh } from '@/lib/hooks/useListRefresh';
import BroadcastTemplatesTable from './BroadcastTemplatesTable';
import { PageTour } from '@/components/tour/PageTour';
import { TourButton } from '@/components/tour/TourButton';
import { WA_TEMPLATE_PREVIEWS } from '@/components/tour/previews/TemplatePreviews';
import { usePageTour } from '@/lib/hooks/usePageTour';
import { WA_TEMPLATE_EMPTY_TOUR, WA_TEMPLATE_TOUR } from '@/lib/tours/waTemplates';
import AccountSelect from '@/components/omnichannel/AccountSelect';
import { useSelectedWaAccount } from '@/lib/hooks/useSelectedWaAccount';
import { toApiSort } from '@/lib/utils/apiSort';
import { useT } from '@/lib/hooks/useT';
import { dateLocale, pluralText } from '@/lib/utils/language';
import type { SuperTableState } from '@/components/ui/super-table';
import {
  BROADCAST_TEMPLATE_SORT_KEYS,
  type BroadcastTemplate,
  type BroadcastTemplateApprovalStatus,
  type BroadcastTemplatesParams,
} from '@/lib/types/whatsapp-marketing';

export default function BroadcastTemplatesClient() {
  const router = useRouter();
  const { t, language, nav } = useT();
  const text = t.waTemplates;
  const locale = dateLocale(language);

  const {
    data: waAccounts,
    isPending: isAccountsPending,
    isError: isAccountsError,
    refetch: refetchAccounts,
  } = useAccounts('whatsapp');
  // Remembered sender scope: URL, then last-used, then the first account -
  // never blank. Replaces a `useState('')` that reset on every Back
  // navigation and left the table empty behind an unselected dropdown.
  const { accountId, setAccountId, accounts } = useSelectedWaAccount(waAccounts);

  // The table's page, search, filters and sort, all applied by the API.
  // SuperTable debounces the search and goes back to page 1 whenever the
  // search, a filter or the sort changes, so this only mirrors its state.
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<Record<string, unknown>>({});
  const [sorting, setSorting] = useState<{ id: string; desc: boolean }[]>([]);
  const { sortBy, sortOrder } = toApiSort(sorting, BROADCAST_TEMPLATE_SORT_KEYS);

  // Confirmation state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedToDelete, setSelectedToDelete] = useState<string[] | null>(null);

  const listParams: BroadcastTemplatesParams = {
    page,
    limit,
    search: searchQuery || undefined,
    account_id: accountId || undefined,
    status: (filters.status as BroadcastTemplateApprovalStatus | undefined) || undefined,
    language: (filters.language as string | undefined) || undefined,
    sort_by: sortBy,
    sort_order: sortOrder,
  };
  const { data, isLoading, isError, refetch } = useBroadcastTemplates(listParams, {
    enabled: !!accountId,
  });

  const templates = data?.data?.templates || [];
  const totalCount = data?.data?.total || 0;

  // Without a WhatsApp account nothing on this page works yet (no template can
  // be created), so it has no guide and no Guide button until one is connected.
  const noAccount = !isAccountsPending && !isAccountsError && accounts.length === 0;
  // The guide waits for the accounts and then for the chosen account's
  // templates: the template query is disabled, not loading, until an account
  // is chosen, so `isLoading` alone would let it start on an empty list.
  const hasLoaded = !isAccountsError && accounts.length > 0 && data !== undefined && !isLoading && !isError;
  const tour = usePageTour(templates.length === 0 ? WA_TEMPLATE_EMPTY_TOUR : WA_TEMPLATE_TOUR, { ready: hasLoaded });

  const duplicateMutation = useDuplicateBroadcastTemplates();
  const deleteMutation = useDeleteBroadcastTemplate();
  const bulkDeleteMutation = useBulkDeleteBroadcastTemplates();

  // Loading state and batch-1 refresh around Duplicate/Delete. Its loading
  // flag is deliberately not TanStack's `isFetching`: that is also true while
  // a cached list is re-checked on the way back to this page, and SuperTable
  // holds rows back while it is set - the cached rows would give way to "No
  // templates found" until the request returned.
  const listRefresh = useListRefresh({
    batchIndex: page - 1,
    firstBatchKey: broadcastTemplatesKey({ ...listParams, page: 1 }),
  });

  const handleStateChange = (state: SuperTableState) => {
    setPage(state.pagination.pageIndex + 1);
    setLimit(state.pagination.pageSize);
    setSearchQuery(state.globalFilter || '');
    setFilters(state.filters ?? {});
    setSorting(state.sorting ?? []);
  };

  const handleCreate = () => {
    router.push('/whatsapp-marketing/template-broadcasting/create');
  };

  const handleEdit = (template: BroadcastTemplate) => {
    router.push(`/whatsapp-marketing/template-broadcasting/${template.id}`);
  };

  const handleDuplicate = (ids: string[]) =>
    listRefresh.run(async () => {
      try {
        await duplicateMutation.mutateAsync({ template_ids: ids });
        notify.success(pluralText(text.toasts.duplicated, ids.length, locale));
        await listRefresh.refresh();
      } catch (err: any) {
        notify.error(err.message || text.toasts.duplicateFailed);
      }
    });

  const handleDeleteRequest = (ids: string[]) => {
    setSelectedToDelete(ids);
    setConfirmOpen(true);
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
        notify.error(err.message || text.toasts.deleteFailed);
      } finally {
        setConfirmOpen(false);
        setSelectedToDelete(null);
      }
      // After the popup has closed, so it does not wait on the list. On a
      // failure too: a bulk delete that failed part-way has removed the rest.
      await listRefresh.refresh();
    });

  return (
    <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
      <PageHeader
        title={text.title}
        titleAction={tour.enabled && !noAccount && <TourButton ref={tour.buttonRef} onClick={tour.start} disabled={!hasLoaded} />}
        breadcrumbs={[
          { label: nav("WhatsApp Marketing") },
          { label: nav("Templates") },
        ]}
      />
      <PageTour tour={tour} text={t.tour.waTemplates} previews={WA_TEMPLATE_PREVIEWS} />

      {accounts.length > 1 && (
        <Box data-tour="template-account" sx={{ maxWidth: 360 }}>
          <Typography variant="body2" sx={{ mb: 1, fontWeight: 500 }}>
            {text.account}
          </Typography>
          <AccountSelect
            accounts={accounts}
            value={accountId}
            onChange={(id) => {
              setAccountId(id);
              setPage(1);
            }}
            placeholder={text.chooseAccount}
          />
        </Box>
      )}

      {/* Error state renders inside the table (with Retry) — SuperTable owns it */}
      <BroadcastTemplatesTable
        templates={templates}
        // Three ways to be loading, each with rows to show soon:
        //  - the WhatsApp accounts are still loading. The template query
        //    waits on an account and is disabled until then, and a disabled
        //    query is not `isLoading`, so this used to show "No templates
        //    found" on every first open and refresh;
        //  - the template query itself (`isLoading` = no data at all yet);
        //  - a Duplicate/Delete until the refreshed list lands. With rows on
        //    screen SuperTable shows this as its progress bar, and while the
        //    list restarts from batch 1 as a skeleton.
        isLoading={isLoading || isAccountsPending || listRefresh.isRefreshing}
        isError={isError || isAccountsError}
        errorMessage={
          isAccountsError
            ? text.loadAccountsFailed
            : text.loadFailed
        }
        onRetry={() => (isAccountsError ? refetchAccounts() : refetch())}
        // The account is a scope, not a filter the table knows about: without
        // it here, switching account after scrolling kept the old account's
        // batches above the new one's.
        resetPageKey={accountId}
        restartKey={listRefresh.restartKey}
        totalCount={totalCount}
        onStateChange={handleStateChange}
        onCreate={handleCreate}
        onEdit={handleEdit}
        onDuplicate={handleDuplicate}
        onDeleteRequest={handleDeleteRequest}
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
    </div>
  );
}
