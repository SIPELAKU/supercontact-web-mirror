"use client";

import { format } from 'date-fns';
import { useCallback, useMemo, useState } from "react";
import { Plus, ShieldOff, Trash2 } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import { AppButton } from "@/components/ui/app-button";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperTable, MRT_ColumnDef, type SuperTableState } from "@/components/ui/super-table";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import ComplianceTabs from "@/components/data-intelligence/compliance/ComplianceTabs";
import AddSuppressionEntryModal from "@/components/data-intelligence/compliance/AddSuppressionEntryModal";
import {
    suppressionEntriesKey,
    useDeleteSuppressionEntry,
    useSuppressionEntries,
    type SuppressionListParams,
} from "@/lib/hooks/useCompliance";
import { useListRefresh } from "@/lib/hooks/useListRefresh";
import {
    INITIAL_SUPPRESSION_PARAMS,
    sameSuppressionParams,
    suppressionParamsFrom,
} from "@/components/data-intelligence/compliance/suppressionParams";
import { notify } from "@/lib/notifications";
import { handleError } from "@/lib/utils/errorHandler";
import { SuppressionEntryItem } from "@/lib/types/compliance";
import { useT } from "@/lib/hooks/useT";
import { formatText, valueLabel } from "@/lib/utils/language";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";

export default function SuppressionListPage() {
    // Paged, searched (in the reason) and filtered by the API: see suppressionParams.
    const [params, setParams] = useState<SuppressionListParams>(INITIAL_SUPPRESSION_PARAMS);
    const { data: response, isLoading, isFetching, isError, refetch } = useSuppressionEntries(params);
    const entries = response?.data || [];
    // After adding or removing an entry the list starts again from batch 1.
    const listRefresh = useListRefresh({
        batchIndex: params.page - 1,
        firstBatchKey: suppressionEntriesKey({ ...params, page: 1 }),
    });

    const handleStateChange = useCallback((state: SuperTableState) => {
        const next = suppressionParamsFrom(state);
        setParams((prev) => (sameSuppressionParams(prev, next) ? prev : next));
    }, []);
    const [openAdd, setOpenAdd] = useState(false);
    const deleteEntry = useDeleteSuppressionEntry();
    const { confirm, confirmationPopup } = useConfirmationPopup();
    const { t, language, nav } = useT();
    const text = t.compliance.suppression;
    const typeOptions = Object.entries(text.types).map(([value, label]) => ({ value, label }));

    const handleDelete = (id: string) => {
        confirm({
            variant: "danger",
            title: text.removeTitle,
            description: text.removeDescription,
            confirmText: text.remove,
            cancelText: t.common.confirm.cancel,
            onConfirm: () =>
                listRefresh.run(async () => {
                    try {
                        await deleteEntry.mutateAsync(id);
                        notify.success(text.removed, { description: text.removedDescription });
                        await listRefresh.refresh();
                    } catch (err: any) {
                        notify.error(t.compliance.error, { description: handleError(err, "Remove Suppression Entry") });
                    }
                }),
        });
    };

    const columns = useMemo<MRT_ColumnDef<SuppressionEntryItem>[]>(
        () => [
            {
                accessorKey: "entry_type",
                header: t.compliance.type,
                filterFn: "equals",
                Cell: ({ cell }) => (
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                        {valueLabel(text.types, cell.getValue<string>())}
                    </span>
                ),
            },
            {
                accessorKey: "reason",
                header: text.reason,
                enableColumnFilter: false,
                Cell: ({ cell }) => (
                    <span className="text-sm text-gray-600">{cell.getValue<string>() || "-"}</span>
                ),
            },
            {
                accessorKey: "created_at",
                header: text.added,
                enableColumnFilter: false,
                Cell: ({ cell }) => (
                    <span className="text-sm text-gray-600">
                        {format(new Date(cell.getValue<string>()), "dd MMM yyyy, HH:mm", {
                            locale: dateFnsLocale(language),
                        })}
                    </span>
                ),
            },
        ],
        [t, text, language]
    );

    return (
        <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
            <PageHeader
                title={formatText(t.compliance.title, { page: t.compliance.pages.suppression })}
                breadcrumbs={[
                    { label: nav("Data Intelligence") },
                    { label: nav("Compliance") },
                    { label: t.compliance.pages.suppression },
                ]}
                actions={
                    <AppButton
                        onClick={() => setOpenAdd(true)}
                        variantStyle="primary"
                        startIcon={<Plus size={16} />}
                    >
                        {text.add}
                    </AppButton>
                }
            />

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 min-h-[300px]">
                <ComplianceTabs />

                <section className="px-6 pt-5">
                    <p className="max-w-lg text-sm text-gray-500">{text.intro}</p>
                </section>

                <div className="mx-6 my-6">
                    <SuperTable<SuppressionEntryItem>
                        tableId="suppression-list-table"
                        urlKey=""
                        columns={columns}
                        data={entries}
                        isLoading={isLoading || listRefresh.isRefreshing}
                        isFetching={isFetching}
                        isError={isError}
                        errorMessage={text.loadFailed}
                        onRetry={() => refetch()}
                        rowActions={[
                            {
                                id: "remove",
                                label: text.remove,
                                icon: <Trash2 size={16} />,
                                destructive: true,
                                onClick: (row) => handleDelete(row.id),
                            },
                        ]}
                        rowCount={response?.meta?.total}
                        manualPagination
                        manualFiltering
                        onStateChange={handleStateChange}
                        restartKey={listRefresh.restartKey}
                        renderEmptyState={({ hasActiveFilters, hasSearch }) =>
                            hasActiveFilters || hasSearch ? (
                                <EmptyState icon={ShieldOff} title={text.noMatch} description={text.noMatchDescription} />
                            ) : (
                                <EmptyState
                                    icon={ShieldOff}
                                    title={text.emptyTitle}
                                    description={text.emptyDescription}
                                    action={{ label: text.add, onClick: () => setOpenAdd(true), icon: <Plus size={16} /> }}
                                />
                            )
                        }
                        entityLabel={text.entity}
                        searchPlaceholder={text.search}
                        filters={[
                            {
                                id: "entry_type",
                                label: t.compliance.type,
                                type: "select",
                                options: typeOptions,
                            },
                        ]}
                        features={{
          urlSync: true,
                            globalFilter: true,
                            // (filters moved to the declarative `filters` prop)
                            pagination: true,
                            // The API always lists the newest first and has no other order.
                            sorting: false,
                        }}
                    />
                </div>
            </div>

            <AddSuppressionEntryModal
                open={openAdd}
                onClose={() => setOpenAdd(false)}
                onSaved={() => void listRefresh.refreshAfterSave()}
            />
            {confirmationPopup}
        </div>
    );
}
