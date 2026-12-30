// app/whatsapp-marketing/group-broadcasting/[id]/page.tsx
"use client";

import { AppButton } from '@/components/ui/app-button';
import { ConfirmationPopup } from '@/components/ui/confirmation-popup';
import PageHeader from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { SuperTable, MRT_ColumnDef } from '@/components/ui/super-table';
import {
    groupBroadcastDetailKey,
    useGroupBroadcastDetail,
    useGroupBroadcastCampaigns,
    useRemoveGroupRecipients,
} from '@/lib/hooks/useGroupBroadcasts';
import { markListsStale, useListRefresh } from '@/lib/hooks/useListRefresh';
import { useSalesChanged } from '@/lib/store/salesChanges';
import { notify } from '@/lib/notifications';
import {
    Box,
    Chip,
    CircularProgress,
    Typography
} from '@mui/material';
import { AppTabs } from '@/components/ui/app-tabs';
import { format } from 'date-fns';
import { Upload, Plus, Eye, Send, Trash2, Users, History } from 'lucide-react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import AddRecipientModal from '@/components/whatsapp-marketing/recipients/AddRecipientModal';
import { ImportFileModal } from '@/components/import-history/ImportFileModal';
import { useImportDataChanged } from '@/lib/hooks/useImportDataChanged';
import ImportHistoryModal from '@/components/import-history/ImportHistoryModal';
import ViewBroadcastCampaignStatsModal from '@/components/whatsapp-marketing/group-broadcasting/modals/ViewBroadcastCampaignStatsModal';
import { useQueryClient } from '@tanstack/react-query';
import { BroadcastCampaign, WaRecipient } from '@/lib/types/whatsapp-marketing';
import { useT } from '@/lib/hooks/useT';
import { dateFnsLocale } from '@/lib/utils/dateFnsLocale';
import { getErrorMessage } from '@/lib/utils/errorHandler';
import { dateLocale, formatText, pluralText } from '@/lib/utils/language';
import { richText } from '@/lib/utils/richText';

type GroupTab = 'recipients' | 'campaigns';
const VALID_TABS: GroupTab[] = ['recipients', 'campaigns'];


// Rebuilding the URL from a template silently discards every OTHER query
// param - the table's own ?p / ?q / ?sort included - so switching tabs threw
// away the page and search the user had set. Merge instead of replace.
function withTab(pathname: string, current: URLSearchParams, tab: string) {
  const params = new URLSearchParams(current.toString());
  params.set("tab", tab);
  return `${pathname}?${params.toString()}`;
}

const GroupBroadcastDetailPage = () => {
    const params = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const broadcastGroupId = String(params.id);
    const { t, language, nav } = useT();
    const text = t.waGroups;
    const detail = text.detail;

    const [activeTab, setActiveTab] = useState<GroupTab>(() => {
        const fromUrl = searchParams.get('tab') as GroupTab | null;
        return fromUrl && VALID_TABS.includes(fromUrl) ? fromUrl : 'recipients';
    });

    const queryClient = useQueryClient();
    const [isAddRecipientModalOpen, setAddRecipientModalOpen] = useState(false);
    const [isImportModalOpen, setImportModalOpen] = useState(false);
    const [isImportHistoryOpen, setImportHistoryOpen] = useState(false);
    const [isViewModalOpen, setViewModalOpen] = useState(false);
    const [selectedCampaign, setSelectedCampaign] = useState<BroadcastCampaign | null>(null);
    const [recipientToRemove, setRecipientToRemove] = useState<WaRecipient | null>(null);
    // The ids, and the table's own clearSelection so the checkboxes reset.
    const [bulkTarget, setBulkTarget] = useState<{ ids: string[]; clearSelection: () => void } | null>(null);
    const [isRemoveAllOpen, setRemoveAllOpen] = useState(false);

    // Pagination for recipients (server-side via SuperTable state)
    const [recipientPage, setRecipientPage] = useState(0);
    const [recipientRowsPerPage, setRecipientRowsPerPage] = useState(10);

    // Pagination + search for campaigns (server-side; SuperTable debounces
    // the search input 500ms before it reaches onStateChange)
    const [campaignPage, setCampaignPage] = useState(0);
    const [campaignRowsPerPage, setCampaignRowsPerPage] = useState(10);
    const [campaignSearch, setCampaignSearch] = useState('');

    const { data: detailData, isLoading: isLoadingDetail, isFetching: isFetchingDetail, error: detailError } = useGroupBroadcastDetail(
        broadcastGroupId,
        recipientPage + 1,
        recipientRowsPerPage
    );

    const { data: campaignsData, isLoading: isLoadingCampaigns } = useGroupBroadcastCampaigns(
        broadcastGroupId,
        campaignPage + 1,
        campaignRowsPerPage,
        campaignSearch,
        activeTab === 'campaigns'
    );

    const groupBroadcast = detailData?.data;
    const recipients = groupBroadcast?.recipients?.recipients || [];
    const totalRecipients = groupBroadcast?.recipients?.total || 0;

    const campaigns = campaignsData?.data?.broadcasts || [];
    const totalCampaigns = campaignsData?.data?.total || 0;

    const handleTabChange = (tab: GroupTab) => {
        setActiveTab(tab);
        // Written straight into the address (Next.js reads it back into
        // useSearchParams at once). A router.replace first waits for the server,
        // and meanwhile the table that opens with the tab wrote the address it
        // still saw (the old tab, or none): a reload opened the wrong tab.
        window.history.replaceState(null, "", withTab(`/whatsapp-marketing/group-broadcasting/${broadcastGroupId}`, searchParams, tab));
    };

    // A plain refetch is not enough: the lazy table keeps the batches it has
    // loaded, so a removed recipient would stay (see useListRefresh).
    const listRefresh = useListRefresh({
        batchIndex: recipientPage,
        firstBatchKey: groupBroadcastDetailKey(broadcastGroupId, 1, recipientRowsPerPage),
    });
    const handleSuccess = () => {
        markListsStale(queryClient, ['group-broadcasts']);
        void listRefresh.refreshAfterSave();
    };
    useImportDataChanged('recipients', handleSuccess);
    useSalesChanged(['broadcast_group'], handleSuccess, broadcastGroupId);

    const removeMutation = useRemoveGroupRecipients();
    const removeRecipients = (
        recipientIds: string[] | 'all',
        texts: { done: string; failed: string },
        close: () => void,
        onRemoved?: () => void
    ) =>
        listRefresh.run(async () => {
            try {
                await removeMutation.mutateAsync({ groupId: broadcastGroupId, recipientIds });
                notify.success(texts.done);
                onRemoved?.();
            } catch (err) {
                notify.error(getErrorMessage(err, texts.failed));
            } finally {
                close();
            }
            // After the popup has closed, so it does not wait on the list.
            await listRefresh.refresh();
        });

    const recipientColumns = useMemo<MRT_ColumnDef<WaRecipient>[]>(
        () => [
            {
                accessorKey: 'name',
                header: detail.columns.name,
                Cell: ({ cell }) => <>{cell.getValue<string>() || '-'}</>,
            },
            {
                accessorKey: 'email',
                header: detail.columns.email,
                Cell: ({ cell }) => <>{cell.getValue<string>() || '-'}</>,
            },
            {
                accessorKey: 'phone_number',
                header: detail.columns.phone,
                Cell: ({ cell }) => <>{cell.getValue<string>() || '-'}</>,
            },
            {
                accessorKey: 'company',
                header: detail.columns.company,
                Cell: ({ cell }) => <>{cell.getValue<string>() || '-'}</>,
            },
        ],
        [detail]
    );

    const campaignColumns = useMemo<MRT_ColumnDef<BroadcastCampaign>[]>(
        () => [
            {
                accessorKey: 'name',
                header: detail.columns.campaign,
            },
            {
                accessorKey: 'sent_at',
                header: detail.columns.sentDate,
                Cell: ({ cell }) => {
                    const value = cell.getValue<string>();
                    return <>{value ? format(new Date(value), 'dd MMM yyyy, HH:mm', { locale: dateFnsLocale(language) }) : '-'}</>;
                },
            },
            {
                id: 'sent',
                accessorFn: (row) => row.stats.sent,
                header: t.waBroadcasts.metrics.sent,
            },
            {
                id: 'delivered',
                accessorFn: (row) => row.stats.delivered,
                header: t.waBroadcasts.metrics.delivered,
            },
            {
                id: 'read',
                accessorFn: (row) => row.stats.read,
                header: t.waBroadcasts.metrics.read,
            },
            {
                id: 'failed',
                accessorFn: (row) => row.stats.failed,
                header: t.waBroadcasts.metrics.failed,
            },
        ],
        [detail, language, t.waBroadcasts.metrics]
    );

    if (detailError && !groupBroadcast) {
        return (
            <Box sx={{ p: 3 }}>
                <Typography color="error">{detail.loadFailed}</Typography>
                <AppButton onClick={() => router.push('/whatsapp-marketing/group-broadcasting')} sx={{ mt: 2 }} variantStyle="primary">
                    {detail.back}
                </AppButton>
            </Box>
        );
    }

    if (isLoadingDetail && !groupBroadcast) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '400px' }}>
                <CircularProgress />
            </Box>
        );
    }

    if (!groupBroadcast) return null;

    return (
        <Box className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 pb-6">
            <PageHeader
                title={groupBroadcast.name}
                breadcrumbs={[
                    { label: nav("WhatsApp Marketing") },
                    { label: text.title, href: "/whatsapp-marketing/group-broadcasting" },
                    { label: groupBroadcast.name }
                ]}
                backHref="/whatsapp-marketing/group-broadcasting"
                backLabel={detail.back}
            />

            <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
                <Typography variant="h5" sx={{ fontWeight: 600 }}>
                    {groupBroadcast.name}
                </Typography>
                <Chip
                    label={pluralText(detail.recipientCount, groupBroadcast.recipient_count, dateLocale(language))}
                    color="primary"
                    size="medium"
                />
            </Box>

            <Box sx={{ mb: 3 }}>
                <AppTabs<GroupTab>
                    value={activeTab}
                    onChange={handleTabChange}
                    tabs={[
                        { value: 'recipients', label: detail.tabs.recipients },
                        { value: 'campaigns', label: detail.tabs.campaigns },
                    ]}
                />
            </Box>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                {/* Recipients Tab */}
                {activeTab === 'recipients' && (
                    // INTERIM: the /broadcast-groups/{id} recipients endpoint does not
                    // support a `search` param yet, so the search box filters
                    // client-side over the currently loaded page only (manualFiltering
                    // stays off). Switch to a server `search` param once the backend
                    // supports it.
                    <SuperTable<WaRecipient>
                        entityLabel={detail.recipientEntity}
                        searchPlaceholder={detail.searchRecipients}
                        tableId="group-broadcast-recipients-table"
                        urlKey=""
                        columns={recipientColumns}
                        data={recipients}
                        getRowId={(row) => row.id}
                        isLoading={isLoadingDetail || listRefresh.isRefreshing}
                        isFetching={isFetchingDetail}
                        restartKey={listRefresh.restartKey}
                        manualPagination={true}
                        rowCount={totalRecipients}
                        onStateChange={(state) => {
                            setRecipientPage(state.pagination.pageIndex);
                            setRecipientRowsPerPage(state.pagination.pageSize);
                        }}
                        renderTopLeftToolbar={() => (
                            <Box sx={{ display: 'flex', gap: 2 }}>
                                <AppButton
                                    variantStyle="outline"
                                    onClick={() => setImportHistoryOpen(true)}
                                    startIcon={<History size={16} />}
                                    color="primary"
                                >
                                    {detail.importHistory}
                                </AppButton>
                                <AppButton
                                    variantStyle="outline"
                                    onClick={() => setImportModalOpen(true)}
                                    startIcon={<Upload size={16} />}
                                    color="primary"
                                >
                                    {detail.import}
                                </AppButton>
                                <AppButton
                                    variantStyle="primary"
                                    onClick={() => setAddRecipientModalOpen(true)}
                                    startIcon={<Plus size={16} />}
                                >
                                    {detail.addRecipient}
                                </AppButton>
                            </Box>
                        )}
                        renderEmptyState={() => (
                            <EmptyState
                                icon={Users}
                                title={detail.emptyRecipientsTitle}
                                description={detail.emptyRecipientsDescription}
                                action={{ label: detail.addRecipient, onClick: () => setAddRecipientModalOpen(true), icon: <Plus size={16} /> }}
                            />
                        )}
                        rowActions={[
                            {
                                id: 'remove',
                                label: detail.actions.remove,
                                icon: <Trash2 size={16} />,
                                destructive: true,
                                onClick: (row) => setRecipientToRemove(row),
                            },
                        ]}
                        renderBulkActions={({ selectedRows, clearSelection }) => (
                            <div className="flex gap-2 items-center flex-wrap">
                                <AppButton
                                    variantStyle="danger"
                                    startIcon={<Trash2 size={16} />}
                                    onClick={() => setBulkTarget({ ids: selectedRows.map((row) => row.id), clearSelection })}
                                >
                                    {formatText(detail.bulk.remove, { count: selectedRows.length })}
                                </AppButton>
                                <AppButton
                                    variantStyle="soft"
                                    color="danger"
                                    startIcon={<Trash2 size={16} />}
                                    onClick={() => setRemoveAllOpen(true)}
                                >
                                    {detail.bulk.removeAll}
                                </AppButton>
                            </div>
                        )}
                        features={{
          rowSelection: 'multi',
          urlSync: true,
                            // API has no sort params - avoid a misleading page-only sort
                            sorting: false,
                            globalFilter: true,
                            columnFilters: false,
                            pagination: true,
                            pageSizeOptions: [5, 10, 25, 50],
                        }}
                    />
                )}

                {/* Campaigns Tab */}
                {activeTab === 'campaigns' && (
                    <SuperTable<BroadcastCampaign>
                        tableId="group-broadcast-campaigns-table"
                        entityLabel={detail.campaignEntity}
                        columns={campaignColumns}
                        data={campaigns}
                        isLoading={isLoadingCampaigns}
                        manualPagination={true}
                        manualFiltering={true}
                        rowCount={totalCampaigns}
                        onStateChange={(state) => {
                            setCampaignPage(state.pagination.pageIndex);
                            setCampaignRowsPerPage(state.pagination.pageSize);
                            setCampaignSearch(state.globalFilter);
                        }}
                        onRowClick={(row) => {
                            setSelectedCampaign(row);
                            setViewModalOpen(true);
                        }}
                        rowActions={[
                            {
                                id: 'view',
                                label: detail.view,
                                icon: <Eye size={16} />,
                                onClick: (row) => {
                                    setSelectedCampaign(row);
                                    setViewModalOpen(true);
                                },
                            },
                        ]}
                        renderEmptyState={() => (
                            <EmptyState
                                icon={Send}
                                title={detail.emptyCampaignsTitle}
                                description={detail.emptyCampaignsDescription}
                            />
                        )}
                        features={{
                            // API has no sort params - avoid a misleading page-only sort
                            sorting: false,
                            globalFilter: true,
                            columnFilters: false,
                            pagination: true,
                            pageSizeOptions: [5, 10, 25, 50],
                        }}
                    />
                )}
            </div>

            <AddRecipientModal
                open={isAddRecipientModalOpen}
                recipientType="whatsapp"
                onClose={() => setAddRecipientModalOpen(false)}
                onSuccess={handleSuccess}
                target="broadcast_group"
                broadcastGroupId={broadcastGroupId}
            />

            <ImportFileModal
                view="broadcast_group"
                groupIds={[broadcastGroupId]}
                open={isImportModalOpen}
                onClose={() => setImportModalOpen(false)}
                // A background job (FE-4): track it in Import History, which
                // refreshes the members when it completes.
                onSuccess={() => setImportHistoryOpen(true)}
            />

            <ImportHistoryModal
                open={isImportHistoryOpen}
                onClose={() => setImportHistoryOpen(false)}
                view="broadcast_group"
                onDataChanged={handleSuccess}
            />

            <ConfirmationPopup
                isOpen={Boolean(recipientToRemove)}
                onClose={() => {
                    if (!removeMutation.isPending) setRecipientToRemove(null);
                }}
                onConfirm={() => {
                    if (!recipientToRemove) return;
                    return removeRecipients(
                        [recipientToRemove.id],
                        { done: detail.toasts.removed, failed: detail.toasts.removeFailed },
                        () => setRecipientToRemove(null)
                    );
                }}
                title={detail.removeOne.title}
                description={richText(detail.removeOne.description, {
                    name: <strong>{recipientToRemove?.name || recipientToRemove?.phone_number || '-'}</strong>,
                })}
                confirmText={detail.remove}
                cancelText={detail.cancel}
                variant="danger"
                isLoading={removeMutation.isPending}
            />

            <ConfirmationPopup
                isOpen={Boolean(bulkTarget)}
                onClose={() => {
                    if (!removeMutation.isPending) setBulkTarget(null);
                }}
                onConfirm={() => {
                    if (!bulkTarget) return;
                    return removeRecipients(
                        bulkTarget.ids,
                        {
                            done: pluralText(detail.toasts.removedMany, bulkTarget.ids.length, dateLocale(language)),
                            failed: detail.toasts.removeFailed,
                        },
                        () => setBulkTarget(null),
                        bulkTarget.clearSelection
                    );
                }}
                title={detail.removeMany.title}
                description={richText(
                    (bulkTarget?.ids.length ?? 0) === 1 ? detail.removeMany.description.one : detail.removeMany.description.other,
                    { count: <strong>{(bulkTarget?.ids.length ?? 0).toLocaleString(dateLocale(language))}</strong> }
                )}
                confirmText={detail.remove}
                cancelText={detail.cancel}
                variant="danger"
                isLoading={removeMutation.isPending}
            />

            <ConfirmationPopup
                isOpen={isRemoveAllOpen}
                onClose={() => {
                    if (!removeMutation.isPending) setRemoveAllOpen(false);
                }}
                onConfirm={() =>
                    removeRecipients(
                        'all',
                        { done: detail.toasts.removedAll, failed: detail.toasts.removeFailed },
                        () => setRemoveAllOpen(false)
                    )
                }
                title={detail.removeAll.title}
                description={richText(detail.removeAll.description, {
                    warning: <strong>{detail.removeAll.warning}</strong>,
                    all: <strong>{detail.removeAll.all}</strong>,
                })}
                confirmText={detail.removeAll.confirm}
                cancelText={detail.cancel}
                variant="danger"
                isLoading={removeMutation.isPending}
            />

            <ViewBroadcastCampaignStatsModal
                open={isViewModalOpen}
                onClose={() => {
                    setViewModalOpen(false);
                    setSelectedCampaign(null);
                }}
                campaign={selectedCampaign}
                onRefresh={() => {
                    queryClient.invalidateQueries({ queryKey: ['group-broadcast-campaigns', broadcastGroupId] });
                }}
            />
        </Box>
    );
};

export default GroupBroadcastDetailPage;
