"use client";

// components/email-marketing/campaigns/CampaignStatsPanel.tsx
//
// The read view of a campaign, lifted out of ViewCampaignStatsModal's Dialog
// so the same content can be a real page at /email-marketing/campaigns/[id].
// Campaign statistics deserve a URL you can paste to a colleague; a Dialog
// has none. The modal is now a thin wrapper around this.

import {
    Alert,
    Box,
    CardActionArea,
    Chip,
    Grid,
    IconButton,
    Paper,
    Stack,
    Tooltip,
    Typography
} from '@mui/material';
import { useMemo, useEffect, useState } from 'react';
import { SuperTable, MRT_ColumnDef } from '@/components/ui/super-table';
import { useCampaignDetail, useCampaignSubscribers, useExportCampaignSubscribers } from '@/lib/hooks/useCampaigns';
import { CAMPAIGN_SUBSCRIBER_SORT_KEYS, Campaign, CampaignSubscriber } from '@/lib/types/email-marketing';
import { toApiSort } from '@/lib/utils/apiSort';
import { format } from 'date-fns';
import { Activity, AlertTriangle, Ban, Download, FlaskConical, Mail, MousePointerClick, Percent, RefreshCcw, ShieldAlert, Users } from 'lucide-react';
import { EmptyState } from '@/components/ui/empty-state';
import { ExportFormatMenu } from '@/components/ui/export-format-menu';
import { Spinner } from '@/components/ui/spinner';
import { notify } from '@/lib/notifications';
import { downloadRows, statusLabel, type ExportFileFormat } from '@/lib/utils/exportRows';
import { themed } from "@/lib/constants/theme";
import {
    subscriberExportColumns,
    subscriberExportFileName,
    type ExportableSubscriberStatus,
} from './subscriberExport';
import { useT } from '@/lib/hooks/useT';
import { dateLocale, formatText, pluralText } from '@/lib/utils/language';
import { dateFnsLocale } from '@/lib/utils/dateFnsLocale';

// The table's status filter, in sending order. Cumulative like the cards:
// Delivered also lists those who opened or clicked, Bounced also the failed.
// Labels come from the dictionary (emailCampaigns.stats.statusOptions).
const SUBSCRIBER_STATUS_FILTER_VALUES: CampaignSubscriber['status'][] = [
    'pending',
    'sent',
    'delivered',
    'opened',
    'clicked',
    'bounced',
    'dropped',
    'complained',
    'failed',
    'simulated',
];

const StatCard = ({
    title,
    value,
    icon: Icon,
    color,
    onExport,
    exporting = false,
    disabled = false,
}: {
    title: string;
    value: number | string;
    icon: any;
    color: string;
    /** Makes the card a button; it hands over itself, to anchor the format menu. */
    onExport?: (anchor: HTMLElement) => void;
    exporting?: boolean;
    disabled?: boolean;
}) => {
    const { t } = useT();
    const text = t.emailCampaigns.stats;
    const body = (
        <Box sx={{ p: 2.5, display: 'flex', alignItems: 'center', gap: 2, position: 'relative' }}>
            {onExport && (
                <Box sx={{ position: 'absolute', top: 10, right: 10, display: 'flex', color: 'text.secondary' }}>
                    {exporting ? <Spinner /> : <Download size={14} />}
                </Box>
            )}
            <Box
                sx={{
                    p: 1.5,
                    borderRadius: 2,
                    backgroundColor: `${color}15`,
                    color: color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                }}
            >
                <Icon size={24} />
            </Box>
            <Box>
                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, mb: 0.5 }}>
                    {title}
                </Typography>
                <Typography variant="h5" sx={{ fontWeight: 600, color: themed('text', '#111827') }}>
                    {value}
                </Typography>
            </Box>
        </Box>
    );
    const paperSx = { border: `1px solid ${themed('line', '#E5E7EB')}`, borderRadius: 2, overflow: 'hidden' };

    if (!onExport) {
        return <Paper elevation={0} sx={paperSx}>{body}</Paper>;
    }

    // The tooltip sits on the Paper, not on the action area: a disabled button
    // cannot host a tooltip, and the area is disabled while any export runs.
    return (
        <Tooltip title={formatText(text.exportCard, { status: title })}>
            <Paper elevation={0} sx={paperSx}>
                <CardActionArea
                    onClick={(event) => onExport(event.currentTarget)}
                    disabled={disabled}
                    aria-haspopup="menu"
                    aria-label={formatText(text.exportCardLabel, { status: title })}
                >
                    {body}
                </CardActionArea>
            </Paper>
        </Tooltip>
    );
};

export interface CampaignStatsPanelProps {
    /** Seeds the panel so a modal opened from a list row paints instantly. */
    campaign: Campaign | null;
    /** Height of the two-column area. '70vh' in a dialog, 'auto' on a page. */
    height?: string;
    /** Rendered next to the heading - the page puts its actions here. */
    headerActions?: React.ReactNode;
    /** Hide the internal heading when the page already has a PageHeader. */
    showHeading?: boolean;
}

export function CampaignStatsPanel({
    campaign,
    height = '70vh',
    headerActions,
    showHeading = true,
}: CampaignStatsPanelProps) {
    const { t, language } = useT();
    const text = t.emailCampaigns.stats;
    const locale = dateLocale(language);
    const [currentCampaign, setCurrentCampaign] = useState<Campaign | null>(campaign);
    const [tableState, setTableState] = useState({
        pageIndex: 0,
        pageSize: 25,
        globalFilter: "",
        status: "" as CampaignSubscriber['status'] | "",
        sorting: [] as { id: string; desc: boolean }[],
    });
    // Server-side sorting and filtering: on the client they would only cover
    // the rows already loaded. Column ids are the API's sort keys.
    const { sortBy, sortOrder } = toApiSort(tableState.sorting, CAMPAIGN_SUBSCRIBER_SORT_KEYS);

    const { data: campaignData, refetch, isRefetching } = useCampaignDetail(campaign?.id || '');

    const { data: subscribersData, isLoading: isLoadingSubscribers, refetch: refetchSubscribers } = useCampaignSubscribers(
        campaign?.id || '',
        {
            page: tableState.pageIndex + 1,
            limit: tableState.pageSize,
            search: tableState.globalFilter || undefined,
            status: tableState.status || undefined,
            sortBy,
            sortOrder,
        }
    );

    useEffect(() => {
        if (campaignData?.data) {
            setCurrentCampaign(campaignData.data);
        } else if (campaign) {
            setCurrentCampaign(campaign);
        }
    }, [campaignData, campaign]);

    const exportSubscribers = useExportCampaignSubscribers();
    const exportingStatus = exportSubscribers.isPending ? exportSubscribers.variables?.status : undefined;
    // The card that was clicked, while its "CSV or Excel" menu is open.
    const [exportMenu, setExportMenu] = useState<{ anchor: HTMLElement; status: ExportableSubscriberStatus } | null>(null);

    // A card exports the subscribers it counts, from the same endpoint as the
    // table below (is_limit=false returns the whole list). The API's status
    // filter is cumulative, like the cards, and the file's Status column shows
    // how far each one got. The Bounced file also says why each one bounced.
    const handleExport = async (status: ExportableSubscriberStatus, fileFormat: ExportFileFormat) => {
        if (!currentCampaign || exportSubscribers.isPending) return;
        const label = text.cards[status];
        try {
            const rows = await exportSubscribers.mutateAsync({ campaignId: currentCampaign.id, status });
            if (rows.length === 0) {
                notify.warning(formatText(text.noneToExport, { status: label }));
                return;
            }
            // The file itself (name, sheet, headers) stays in English, like the
            // other exports.
            const fileName = subscriberExportFileName(currentCampaign.subject, status, fileFormat);
            await downloadRows(fileName, subscriberExportColumns(status), rows, fileFormat, statusLabel(status));
            notify.success(pluralText(text.exported, rows.length, locale), {
                description: formatText(text.savedAs, { file: fileName }),
            });
        } catch (err: any) {
            notify.error(text.exportFailed, {
                description: err?.message || text.exportFailedDescription,
            });
        }
    };

    const handleChooseFormat = (fileFormat: ExportFileFormat) => {
        const target = exportMenu;
        setExportMenu(null);
        if (target) handleExport(target.status, fileFormat);
    };

    // Props that make a stats card export its subscribers.
    const exportProps = (status: ExportableSubscriberStatus) => ({
        onExport: (anchor: HTMLElement) => setExportMenu({ anchor, status }),
        exporting: exportingStatus === status,
        disabled: exportSubscribers.isPending,
    });

    const columns = useMemo<MRT_ColumnDef<CampaignSubscriber>[]>(() => [
        {
            accessorKey: 'name',
            header: text.columns.name,
            Cell: ({ cell }) => cell.getValue<string>() || '-',
        },
        {
            accessorKey: 'email',
            header: text.columns.email,
        },
        {
            accessorKey: 'status',
            header: text.columns.status,
            // The API's value, shown as it comes; only its colour is ours.
            Cell: ({ cell }) => {
                const val = cell.getValue<string>()?.toLowerCase();
                let color: "primary" | "info" | "success" | "error" | "default" | "warning" = "default";

                switch (val) {
                    case 'pending': color = "warning"; break;
                    case 'sent': color = "primary"; break;
                    case 'delivered': color = "info"; break;
                    case 'opened':
                    case 'clicked': color = "success"; break;
                    case 'bounced':
                    case 'dropped':
                    case 'complained':
                    case 'failed': color = "error"; break;
                    case 'simulated': color = "default"; break;
                    default: color = "default";
                }

                return <Chip label={val || text.unknownStatus} color={color as any} size="small" variant="outlined" />;
            },
        },
        {
            accessorKey: 'error_message',
            header: text.columns.errorMessage,
            // Not one of the API's sort keys.
            enableSorting: false,
            Cell: ({ row, cell }) => {
                const val = cell.getValue<string>();
                const status = row.original.status?.toLowerCase();
                if ((status === 'failed' || status === 'bounced') && val) {
                    return <Typography variant="caption" color="error" sx={{ fontStyle: 'italic' }}>{val}</Typography>;
                }
                return val || '-';
            }
        },
    ], [text]);

    if (!currentCampaign) return null;

    const stats = currentCampaign.stats || {
        delivered: 0,
        opened: 0,
        clicked: 0,
        bounced: 0,
        simulated: 0
    };

    const handleRefresh = () => {
        refetch();
        refetchSubscribers();
    };

    return (
        <>
            <style>
                {`
                    @keyframes spin {
                        from { transform: rotate(0deg); }
                        to { transform: rotate(360deg); }
                    }
                `}
            </style>

            {/* Always rendered: it carries the refresh control, which a page
                needs just as much as a dialog even when the heading is off. */}
            {(
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2, mb: 1 }}>
                    {showHeading && (
                        <Box>
                            <Typography variant="h6" sx={{ fontWeight: 600 }}>
                                {text.heading}
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                                {currentCampaign.subject}
                            </Typography>
                        </Box>
                    )}
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, ml: 'auto' }}>
                        {headerActions}
                        <Tooltip title={text.refresh}>
                            <IconButton onClick={handleRefresh} disabled={isRefetching} aria-label={text.refresh}>
                                <RefreshCcw
                                    size={20}
                                    style={{ animation: isRefetching ? 'spin 1s linear infinite' : 'none' }}
                                />
                            </IconButton>
                        </Tooltip>
                    </Box>
                </Box>
            )}

            <Grid container sx={{ height }}>
                {/* Left Column: Stats */}
                <Grid item xs={12} md={6} sx={{ p: 3, borderRight: `1px solid ${themed('line', '#E5E7EB')}`, overflowY: 'auto', minHeight: 0 }}>
                    <Stack spacing={3}>
                        <Box
                            sx={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                p: 2,
                                bgcolor: themed('raised', '#F3F4F6'),
                                borderRadius: 2
                            }}
                        >
                            <Box>
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                    {text.status}
                                </Typography>
                                {/* The API's value, shown as it comes. */}
                                <Typography variant="body2" sx={{ fontWeight: 600, textTransform: 'capitalize' }}>
                                    {currentCampaign.status.replace('_', ' ')}
                                </Typography>
                            </Box>
                            <Box>
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                    {text.sentDate}
                                </Typography>
                                <Typography variant="body2" sx={{ fontWeight: 500 }}>
                                    {currentCampaign.sent_at
                                        ? format(new Date(currentCampaign.sent_at), 'dd MMM yyyy, HH:mm', { locale: dateFnsLocale(language) })
                                        : text.notSentYet}
                                </Typography>
                            </Box>
                            <Box>
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                                    {text.totalTarget}
                                </Typography>
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                    {pluralText(text.recipients, currentCampaign.total_target, locale)}
                                </Typography>
                            </Box>
                        </Box>

                        {currentCampaign.status.toLowerCase() === 'failed' && currentCampaign.failure_reason && (
                            <Alert severity="error" variant="outlined">
                                {currentCampaign.failure_reason}
                            </Alert>
                        )}

                        {stats.simulated > 0 && (
                            <Alert severity="info" variant="outlined" icon={<FlaskConical size={18} />}>
                                {pluralText(text.simulated, stats.simulated, locale)}
                            </Alert>
                        )}

                        <Grid container spacing={2}>
                            <Grid item xs={12} sm={6}>
                                <StatCard
                                    title={text.cards.delivered}
                                    value={stats.delivered.toLocaleString(locale)}
                                    icon={Mail}
                                    color="#0ea5e9"
                                    {...exportProps('delivered')}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <StatCard
                                    title={text.cards.opened}
                                    value={stats.opened.toLocaleString(locale)}
                                    icon={Activity}
                                    color="#10b981"
                                    {...exportProps('opened')}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <StatCard
                                    title={text.cards.clicked}
                                    value={stats.clicked.toLocaleString(locale)}
                                    icon={MousePointerClick}
                                    color="#8b5cf6"
                                    {...exportProps('clicked')}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <StatCard
                                    title={text.cards.bounced}
                                    value={stats.bounced.toLocaleString(locale)}
                                    icon={RefreshCcw}
                                    color="#ef4444"
                                    {...exportProps('bounced')}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <StatCard
                                    title={text.cards.bounceRate}
                                    value={`${(stats.bounce_rate * 100).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`}
                                    icon={Percent}
                                    // Industry reference points, not this
                                    // campaign's own history - see the
                                    // deliverability monitoring plan.
                                    color={stats.bounce_rate > 0.05 ? '#ef4444' : '#0ea5e9'}
                                />
                            </Grid>
                            <Grid item xs={12} sm={6}>
                                <StatCard
                                    title={text.cards.complaintRate}
                                    value={`${(stats.complaint_rate * 100).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`}
                                    icon={ShieldAlert}
                                    color={stats.complaint_rate > 0.001 ? '#ef4444' : '#0ea5e9'}
                                />
                            </Grid>
                            {stats.dropped > 0 && (
                                <Grid item xs={12} sm={6}>
                                    <StatCard
                                        title={text.cards.dropped}
                                        value={stats.dropped.toLocaleString(locale)}
                                        icon={Ban}
                                        color="#f97316"
                                    />
                                </Grid>
                            )}
                            {stats.complained > 0 && (
                                <Grid item xs={12} sm={6}>
                                    <StatCard
                                        title={text.cards.complained}
                                        value={stats.complained.toLocaleString(locale)}
                                        icon={AlertTriangle}
                                        color="#ef4444"
                                    />
                                </Grid>
                            )}
                            {stats.simulated > 0 && (
                                <Grid item xs={12} sm={6}>
                                    <StatCard
                                        title={text.cards.simulated}
                                        value={stats.simulated.toLocaleString(locale)}
                                        icon={FlaskConical}
                                        color="#6b7280"
                                    />
                                </Grid>
                            )}
                        </Grid>

                        <ExportFormatMenu
                            anchorEl={exportMenu?.anchor ?? null}
                            title={formatText(text.exportCardLabel, { status: exportMenu ? text.cards[exportMenu.status] : '' })}
                            onClose={() => setExportMenu(null)}
                            onChoose={handleChooseFormat}
                        />
                    </Stack>
                </Grid>

                {/* Right Column: Preview */}
                <Grid
                    item
                    xs={12}
                    md={6}
                    sx={{
                        bgcolor: themed('field', '#F9FAFB'),
                        display: 'flex',
                        flexDirection: 'column',
                        // Stretching to the Status column beside it is what makes
                        // the two panels line up; minHeight only matters when a
                        // campaign has so little to report that the left column is
                        // shorter than a readable preview.
                        minHeight: 320,
                    }}
                >
                    <Box sx={{ p: 2, borderBottom: `1px solid ${themed('line', '#E5E7EB')}`, bgcolor: themed('surface', 'white'), flexShrink: 0 }}>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                            {text.preview}
                        </Typography>
                    </Box>
                    <Box sx={{ flex: 1, minHeight: 0, p: 2, display: 'flex' }}>
                        {currentCampaign.html_content ? (
                            <iframe
                                srcDoc={currentCampaign.html_content}
                                // A bare srcDoc inherits this page's origin, so a
                                // <script> in a pasted template would run here with
                                // access to a non-httpOnly access_token. Nothing needs
                                // to reach into a read-only preview, so it gets the
                                // strongest sandbox there is: opaque origin, no
                                // scripts. Images and CSS still load.
                                sandbox=""
                                style={{
                                    flex: 1,
                                    width: '100%',
                                    minHeight: 0,
                                    border: `1px solid ${themed('line', '#E5E7EB')}`,
                                    borderRadius: '8px',
                                    // The email itself: white in dark mode too.
                                    backgroundColor: '#fff'
                                }}
                                title={text.previewFrame}
                            />
                        ) : (
                            <Box sx={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', border: `1px dashed ${themed('line', '#D1D5DB')}`, borderRadius: 2 }}>
                                <Typography variant="body2" color="text.secondary">
                                    {text.noPreview}
                                </Typography>
                            </Box>
                        )}
                    </Box>
                </Grid>
            </Grid>

            {/* Bottom Section: Subscribers Status Table */}
            <Box sx={{ p: 3, bgcolor: themed('surface', '#fff'), borderTop: `1px solid ${themed('line', '#E5E7EB')}` }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
                    {text.subscribersStatus}
                </Typography>
                <Box className="super-table-container-mini">
                    <SuperTable<CampaignSubscriber>
                        entityLabel={text.subscriberEntity}
                        searchPlaceholder={text.searchSubscribers}
                        tableId="campaign-subscribers-table"
                        data={subscribersData?.data?.contacts || []}
                        columns={columns}
                        rowCount={subscribersData?.data?.total || 0}
                        isLoading={isLoadingSubscribers}
                        onRetry={() => refetchSubscribers()}
                        renderEmptyState={() => (
                            <EmptyState
                                icon={Users}
                                title={text.emptyTitle}
                                description={text.emptyDescription}
                            />
                        )}
                        manualPagination={true}
                        manualFiltering={true}
                        // Sorting asks the API; on the client it would only
                        // reorder the rows already loaded.
                        manualSorting={true}
                        filters={[
                            {
                                id: "status",
                                label: text.statusFilter,
                                type: "select",
                                pinned: true,
                                options: SUBSCRIBER_STATUS_FILTER_VALUES.map((value) => ({
                                    value,
                                    label: text.statusOptions[value],
                                })),
                            },
                        ]}
                        onStateChange={(state) => {
                            setTableState({
                                pageIndex: state.pagination.pageIndex,
                                pageSize: state.pagination.pageSize,
                                globalFilter: state.globalFilter || "",
                                status: (state.filters.status as CampaignSubscriber['status']) || "",
                                sorting: state.sorting || [],
                            });
                        }}
                        features={{
                            pagination: true,
                            globalFilter: true,
                            sorting: true,
                            densityToggle: false,
                            columnVisibility: false,
                            fullScreenToggle: false,
                        }}
                        initialState={{
                            pagination: { pageIndex: 0, pageSize: 10 }
                        }}
                    />
                </Box>
            </Box>
        </>
    );
}

export default CampaignStatsPanel;
