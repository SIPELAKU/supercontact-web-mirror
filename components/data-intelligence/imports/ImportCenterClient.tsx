"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { Chip } from "@mui/material";
import {
    FileUp,
    PlayCircle,
    RefreshCw,
    RotateCcw,
    StopCircle,
} from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import { AppButton } from "@/components/ui/app-button";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperTable, MRT_ColumnDef } from "@/components/ui/super-table";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import ImportJobDetailDialog from "./ImportJobDetailDialog";
import { useAuth } from "@/lib/context/AuthContext";
import { notify } from "@/lib/notifications";
import { handleError } from "@/lib/utils/errorHandler";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText, valueLabel } from "@/lib/utils/language";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";
import { getImportJobs, updateImportJobAction } from "@/lib/api/company-intelligence";
import {
    CompanyImportJobAction,
    CompanyImportJobResponse,
} from "@/lib/types/company-intelligence";
import { sourceGroup } from "@/lib/data/source-groups";

// Shared with ImportCompaniesModal's polling - a job in any other status is
// still moving and worth auto-refreshing.
const TERMINAL_STATUSES = new Set(["Completed", "Failed", "Stopped", "Rolled Back"]);
const AUTO_REFRESH_MS = 5000;

export function statusChipColor(
    status: string
): "default" | "info" | "warning" | "success" | "error" {
    switch (status) {
        case "Queued for Processing":
        case "Queued for Rollback":
            return "info";
        case "Processing":
        case "Rollback Processing":
            return "warning";
        case "Completed":
            return "success";
        case "Failed":
        case "Stopped":
        case "Rolled Back":
            return "error";
        default:
            return "default";
    }
}

// Which PATCH action each status admits - mirrors the API's guards (same
// machinery as the subscriber importer) so a disabled button here is exactly
// a 400 there.
export function allowedJobActions(status: string): Set<CompanyImportJobAction> {
    const allowed = new Set<CompanyImportJobAction>();
    if (status === "Queued for Processing" || status === "Processing") allowed.add("stop");
    if (status === "Stopped") allowed.add("continue");
    if (status === "Stopped" || status === "Completed") allowed.add("rollback");
    if (status === "Failed" || status === "Rolled Back") allowed.add("replay");
    return allowed;
}

export default function ImportCenterClient() {
    const { getToken } = useAuth();
    const { confirm, confirmationPopup } = useConfirmationPopup();
    const { t, language, nav } = useT();
    const text = t.importCenter;
    const history = t.importHistory;
    const { sources } = t.dataIntelligence;

    // ===== Job list =====
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [search, setSearch] = useState("");
    const [jobs, setJobs] = useState<CompanyImportJobResponse[]>([]);
    const [total, setTotal] = useState(0);
    const [isLoading, setIsLoading] = useState(true);
    const [isFetching, setIsFetching] = useState(false);
    // The API's message ("" when it gave none); null = no error.
    const [error, setError] = useState<string | null>(null);

    // ===== Detail dialog =====
    const [selectedJob, setSelectedJob] = useState<CompanyImportJobResponse | null>(null);
    const [actionPending, setActionPending] = useState(false);

    const fetchJobs = useCallback(
        async (background = false) => {
            if (background) setIsFetching(true);
            else setIsLoading(true);
            setError(null);
            try {
                const token = await getToken();
                const data = await getImportJobs(token, { page, limit, search: search || undefined });
                setJobs(data.items || []);
                setTotal(data.total || 0);
                // Keep the open detail dialog in sync with the refreshed row -
                // this is also what moves its status forward while polling.
                setSelectedJob((current) => {
                    if (!current) return current;
                    return data.items?.find((j) => j.id === current.id) ?? current;
                });
            } catch (err: any) {
                // A background poll failing shouldn't blank a table the user
                // is looking at - only surface errors from explicit loads.
                if (!background) setError(err.message || "");
            } finally {
                setIsLoading(false);
                setIsFetching(false);
            }
        },
        [getToken, page, limit, search]
    );

    useEffect(() => {
        fetchJobs();
    }, [fetchJobs]);

    // Auto-refresh while anything on the visible page is still moving (or a
    // just-triggered action hasn't reached a terminal state yet).
    const hasLiveJob = jobs.some((j) => !TERMINAL_STATUSES.has(j.status));
    useEffect(() => {
        if (!hasLiveJob) return;
        const timer = setInterval(() => fetchJobs(true), AUTO_REFRESH_MS);
        return () => clearInterval(timer);
    }, [hasLiveJob, fetchJobs]);

    // fetchJobs is recreated per page/filter change; the action handler runs
    // from dialog callbacks minutes later - go through a ref so it always
    // refreshes with the CURRENT list parameters.
    const fetchJobsRef = useRef(fetchJobs);
    useEffect(() => {
        fetchJobsRef.current = fetchJobs;
    }, [fetchJobs]);

    const runAction = async (job: CompanyImportJobResponse, action: CompanyImportJobAction) => {
        setActionPending(true);
        try {
            const token = await getToken();
            const updated = await updateImportJobAction(token, job.id, action);
            notify.success(formatText(text.actionDone, { action: history.actionNames[action] }), {
                description: formatText(text.actionDoneDescription, {
                    job: job.file_name || text.job,
                    status: updated.status,
                }),
            });
            setSelectedJob((current) => (current?.id === updated.id ? updated : current));
            setJobs((current) => current.map((j) => (j.id === updated.id ? updated : j)));
            fetchJobsRef.current(true);
        } catch (err: any) {
            notify.error(formatText(text.actionFailed, { action: history.actionNames[action] }), {
                description: handleError(err, "Import Job Action"),
            });
        } finally {
            setActionPending(false);
        }
    };

    const handleAction = (job: CompanyImportJobResponse, action: CompanyImportJobAction) => {
        // stop/continue are cheap and reversible; rollback deletes the rows
        // this job created and replay re-runs the whole payload - both get a
        // confirmation step.
        if (action === "rollback" || action === "replay") {
            confirm({
                variant: action === "rollback" ? "danger" : "warning",
                title: action === "rollback" ? text.rollbackTitle : text.replayTitle,
                description: formatText(
                    action === "rollback" ? text.rollbackDescription : text.replayDescription,
                    { job: job.file_name || text.thisJob }
                ),
                confirmText: text.actions[action],
                cancelText: t.common.confirm.cancel,
                onConfirm: () => runAction(job, action),
            });
        } else {
            runAction(job, action);
        }
    };

    const columns = useMemo<MRT_ColumnDef<CompanyImportJobResponse>[]>(
        () => [
            {
                accessorKey: "file_name",
                header: history.columns.fileName,
                enableColumnFilter: false,
                Cell: ({ row }) => (
                    <span className="inline-flex items-center gap-2">
                        <span className="max-w-[260px] truncate font-medium" title={row.original.file_name || undefined}>
                            {row.original.file_name || "-"}
                        </span>
                        {row.original.is_shared_seed && (
                            <span className="shrink-0 rounded-full bg-purple-50 px-2 py-0.5 text-[11px] font-medium text-purple-700">
                                {text.platformSeed}
                            </span>
                        )}
                    </span>
                ),
            },
            {
                accessorKey: "source",
                header: text.columns.source,
                enableColumnFilter: false,
                size: 110,
                // Same icon + short group label idiom as CompanyTable; the
                // raw identifier only appears in the tooltip.
                Cell: ({ row }) => {
                    const raw = row.original.source || "";
                    const group = sourceGroup(raw);
                    const Icon = group.icon;
                    const label = valueLabel(sources, group.label);
                    return (
                        <span
                            className="inline-flex items-center gap-1.5 whitespace-nowrap text-gray-600"
                            title={raw || label}
                        >
                            <Icon size={14} className="shrink-0 text-gray-400" />
                            {label}
                        </span>
                    );
                },
            },
            {
                accessorKey: "status",
                header: text.columns.status,
                enableColumnFilter: false,
                Cell: ({ cell }) => {
                    const status = cell.getValue<string>();
                    return (
                        <Chip
                            label={status}
                            color={statusChipColor(status)}
                            size="small"
                            variant="outlined"
                        />
                    );
                },
            },
            {
                id: "results",
                header: text.columns.results,
                enableColumnFilter: false,
                enableSorting: false,
                Cell: ({ row }) => {
                    const { total_rows, processed_rows, created_rows, skipped_rows, failed_rows } =
                        row.original;
                    const locale = dateLocale(language);
                    return (
                        <div className="flex flex-col gap-0.5 text-xs">
                            <span className="text-gray-400">
                                {formatText(text.processed, {
                                    done: processed_rows.toLocaleString(locale),
                                    total: total_rows.toLocaleString(locale),
                                })}
                            </span>
                            <span className="flex gap-2 whitespace-nowrap">
                                <span className="text-green-600">
                                    {formatText(history.counts.created, { count: created_rows.toLocaleString(locale) })}
                                </span>
                                <span className="text-gray-500">
                                    {formatText(history.counts.skipped, { count: skipped_rows.toLocaleString(locale) })}
                                </span>
                                <span className="text-red-600">
                                    {formatText(history.counts.failed, { count: failed_rows.toLocaleString(locale) })}
                                </span>
                            </span>
                        </div>
                    );
                },
            },
            {
                accessorKey: "created_at",
                header: text.columns.created,
                enableColumnFilter: false,
                Cell: ({ cell }) => {
                    const dateStr = cell.getValue<string>();
                    return (
                        <span className="text-sm text-gray-600">
                            {dateStr
                                ? format(new Date(dateStr), "dd MMM yyyy, HH:mm", { locale: dateFnsLocale(language) })
                                : "-"}
                        </span>
                    );
                },
            },
        ],
        [text, history, sources, language]
    );

    return (
        <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
            <PageHeader
                title={text.title}
                breadcrumbs={[{ label: nav("Data Intelligence") }, { label: nav("Imports") }]}
            />

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 min-h-[300px]">
                <section className="px-6 pt-5">
                    <p className="max-w-2xl text-sm text-gray-500">{text.intro}</p>
                </section>

                <div className="mx-6 my-6">
                    <SuperTable<CompanyImportJobResponse>
                        entityLabel={history.entity}
                        searchPlaceholder={history.search}
                        tableId="company-import-jobs"
                        columns={columns}
                        data={jobs}
                        rowCount={total}
                        isLoading={isLoading}
                        isFetching={isFetching}
                        isError={error !== null}
                        errorMessage={error || text.loadFailed}
                        onRetry={() => fetchJobs()}
                        manualPagination
                        onStateChange={(state) => {
                            if (state.pagination.pageIndex + 1 !== page) {
                                setPage(state.pagination.pageIndex + 1);
                            }
                            if (state.pagination.pageSize !== limit) {
                                setLimit(state.pagination.pageSize);
                                setPage(1);
                            }
                            if ((state.globalFilter || "") !== search) {
                                setSearch(state.globalFilter || "");
                                setPage(1);
                            }
                        }}
                        onRowClick={(row) => setSelectedJob(row)}
                        renderTopLeftToolbar={() => (
                            <AppButton
                                variantStyle="outline"
                                onClick={() => fetchJobs(true)}
                                startIcon={
                                    <RefreshCw size={16} className={isFetching ? "animate-spin" : ""} />
                                }
                            >
                                {history.refresh}
                            </AppButton>
                        )}
                        rowActions={[
                            {
                                id: "stop",
                                label: text.actions.stop,
                                icon: <StopCircle size={16} />,
                                hidden: (row) => !allowedJobActions(row.status).has("stop"),
                                onClick: (row) => handleAction(row, "stop"),
                            },
                            {
                                id: "continue",
                                label: text.actions.continue,
                                icon: <PlayCircle size={16} />,
                                hidden: (row) => !allowedJobActions(row.status).has("continue"),
                                onClick: (row) => handleAction(row, "continue"),
                            },
                            {
                                id: "rollback",
                                label: text.actions.rollback,
                                icon: <RotateCcw size={16} />,
                                destructive: true,
                                hidden: (row) => !allowedJobActions(row.status).has("rollback"),
                                onClick: (row) => handleAction(row, "rollback"),
                            },
                            {
                                id: "replay",
                                label: text.actions.replay,
                                icon: <RefreshCw size={16} />,
                                hidden: (row) => !allowedJobActions(row.status).has("replay"),
                                onClick: (row) => handleAction(row, "replay"),
                            },
                        ]}
                        renderEmptyState={() => (
                            <EmptyState
                                icon={FileUp}
                                title={history.emptyTitle}
                                description={text.emptyDescription}
                            />
                        )}
                        features={{
                            pagination: true,
                            globalFilter: true,
                            columnFilters: false,
                            sorting: false,
                            rowSelection: "none",
                        }}
                    />
                </div>
            </div>

            <ImportJobDetailDialog
                job={selectedJob}
                onClose={() => setSelectedJob(null)}
                onAction={handleAction}
                actionPending={actionPending}
            />
            {confirmationPopup}
        </div>
    );
}
