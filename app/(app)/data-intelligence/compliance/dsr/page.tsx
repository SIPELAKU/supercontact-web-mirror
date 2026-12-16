"use client";

import { format } from 'date-fns';
import { useMemo, useState } from "react";
import { Plus, FileClock, Trash2 } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import { AppButton } from "@/components/ui/app-button";
import { AppSelect } from "@/components/ui/app-select";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperTable, MRT_ColumnDef } from "@/components/ui/super-table";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import ComplianceTabs from "@/components/data-intelligence/compliance/ComplianceTabs";
import CreateDsrRequestModal from "@/components/data-intelligence/compliance/CreateDsrRequestModal";
import { useDeleteDsrRequest, useDsrRequests, useUpdateDsrRequestStatus } from "@/lib/hooks/useCompliance";
import { notify } from "@/lib/notifications";
import { handleError } from "@/lib/utils/errorHandler";
import { DsrRequestItem, DsrRequestStatus } from "@/lib/types/compliance";
import { useT } from "@/lib/hooks/useT";
import { formatText, valueLabel } from "@/lib/utils/language";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";

const STATUSES: DsrRequestStatus[] = ["pending", "in_progress", "completed", "rejected"];

export default function DsrRequestsPage() {
    const { data: response, isLoading, isError, refetch } = useDsrRequests();
    const requests = response?.data || [];
    const [openCreate, setOpenCreate] = useState(false);
    const updateStatus = useUpdateDsrRequestStatus();
    const deleteRequest = useDeleteDsrRequest();
    const { confirm, confirmationPopup } = useConfirmationPopup();
    const { t, language, nav } = useT();
    const text = t.compliance.dsr;
    const typeOptions = Object.entries(text.types).map(([value, label]) => ({ value, label }));
    const statusOptions = STATUSES.map((value) => ({ value, label: text.statuses[value] }));

    const handleDelete = (id: string) => {
        confirm({
            variant: "danger",
            title: text.deleteTitle,
            description: text.deleteDescription,
            confirmText: text.delete,
            cancelText: t.common.confirm.cancel,
            onConfirm: async () => {
                try {
                    await deleteRequest.mutateAsync(id);
                    notify.success(text.deleted, { description: text.deletedDescription });
                } catch (err: any) {
                    notify.error(t.compliance.error, { description: handleError(err, "Delete DSR Request") });
                }
            },
        });
    };

    const applyStatusChange = async (id: string, status: DsrRequestStatus) => {
        try {
            await updateStatus.mutateAsync({ id, status });
            notify.success(text.statusUpdated);
        } catch (err: any) {
            notify.error(t.compliance.error, { description: handleError(err, "Update DSR Status") });
        }
    };

    const handleStatusChange = (id: string, status: DsrRequestStatus, requestType: string) => {
        if (status === "completed" && requestType === "deletion") {
            confirm({
                variant: "warning",
                title: text.completeTitle,
                description: text.completeDescription,
                confirmText: text.continue,
                cancelText: t.common.confirm.cancel,
                onConfirm: () => applyStatusChange(id, status),
            });
            return;
        }
        applyStatusChange(id, status);
    };

    const columns = useMemo<MRT_ColumnDef<DsrRequestItem>[]>(
        () => [
            {
                accessorKey: "subject_name",
                header: text.columns.subject,
                enableColumnFilter: false,
                Cell: ({ row }) => (
                    <div className="flex flex-col gap-0.5">
                        <span className="font-medium text-gray-900">
                            {row.original.subject_name}
                        </span>
                        <span className="text-xs text-gray-500">
                            {row.original.subject_email_or_phone}
                        </span>
                    </div>
                ),
            },
            {
                accessorKey: "request_type",
                header: t.compliance.type,
                filterFn: "equals",
                Cell: ({ cell }) => (
                    <span className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                        {valueLabel(text.types, cell.getValue<string>())}
                    </span>
                ),
            },
            {
                accessorKey: "created_at",
                header: text.columns.received,
                enableColumnFilter: false,
                Cell: ({ cell }) => (
                    <span className="text-sm text-gray-600">
                        {format(new Date(cell.getValue<string>()), "dd MMM yyyy, HH:mm", {
                            locale: dateFnsLocale(language),
                        })}
                    </span>
                ),
            },
            {
                accessorKey: "status",
                header: text.columns.status,
                filterFn: "equals",
                size: 200,
                Cell: ({ row }) => (
                    <AppSelect
                        value={row.original.status}
                        onChange={(e) =>
                            handleStatusChange(
                                row.original.id,
                                e.target.value as DsrRequestStatus,
                                row.original.request_type
                            )
                        }
                        options={statusOptions}
                        height="34px"
                        isBgWhite
                    />
                ),
            },
        ],
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [t, text, language]
    );

    return (
        <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
            <PageHeader
                title={formatText(t.compliance.title, { page: t.compliance.pages.dsr })}
                breadcrumbs={[
                    { label: nav("Data Intelligence") },
                    { label: nav("Compliance") },
                    { label: t.compliance.pages.dsr },
                ]}
                actions={
                    <AppButton
                        onClick={() => setOpenCreate(true)}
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
                    <SuperTable<DsrRequestItem>
                        tableId="dsr-requests-table"
                        urlKey=""
                        columns={columns}
                        data={requests}
                        isLoading={isLoading}
                        isError={isError}
                        errorMessage={text.loadFailed}
                        onRetry={() => refetch()}
                        rowActions={[
                            {
                                id: "delete",
                                label: text.delete,
                                icon: <Trash2 size={16} />,
                                destructive: true,
                                onClick: (row) => handleDelete(row.id),
                            },
                        ]}
                        renderEmptyState={() => (
                            <EmptyState
                                icon={FileClock}
                                title={text.emptyTitle}
                                description={text.emptyDescription}
                                action={{ label: text.add, onClick: () => setOpenCreate(true), icon: <Plus size={16} /> }}
                            />
                        )}
                        initialState={{ sorting: [{ id: "created_at", desc: true }] }}
                        entityLabel={text.entity}
                        searchPlaceholder={text.search}
                        filters={[
                            {
                                id: "request_type",
                                label: t.compliance.type,
                                type: "select",
                                options: typeOptions,
                            },
                            {
                                id: "status",
                                label: text.columns.status,
                                type: "select",
                                options: statusOptions,
                            },
                        ]}
                        features={{
          urlSync: true,
                            globalFilter: true,
                            // (filters moved to the declarative `filters` prop)
                            pagination: true,
                        }}
                    />
                </div>
            </div>

            <CreateDsrRequestModal open={openCreate} onClose={() => setOpenCreate(false)} />
            {confirmationPopup}
        </div>
    );
}
