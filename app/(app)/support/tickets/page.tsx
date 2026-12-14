"use client";

import { useState, useRef } from "react";
import { Plus, Printer } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { TicketTable } from "@/components/support/tickets/TicketTable";
import {
    useTickets,
    useDeleteTicket,
    useBulkDeleteTickets,
    useBulkAssignTickets,
    useBulkUpdateTickets,
} from "@/lib/hooks/useTickets";
import { TicketStatus } from "@/lib/types/Ticket";
import { AddTicketModal } from "@/components/support/tickets/modals/AddTicketModal";
import { EditTicketModal } from "@/components/support/tickets/modals/EditTicketModal";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import { Ticket } from "@/lib/types/Ticket";
import { notify } from "@/lib/notifications";
import { useAuth } from "@/lib/context/AuthContext";
import { usePermission } from "@/lib/hooks/usePermission";


import { useReactToPrint } from "react-to-print";
import { PrintableTable } from "@/components/ui/printable-table";
import PageHeader from "@/components/ui/page-header";
import { SuperTableState } from "@/components/ui/super-table";
import { useT } from "@/lib/hooks/useT";
import { formatText, pluralText, valueLabel } from "@/lib/utils/language";

export default function TicketManagementPage() {
    const { token } = useAuth();
    const { t, nav } = useT();
    const text = t.tickets;
    const toasts = text.toasts;
    const { can } = usePermission();
    const canWrite = can(["tickets:write:my", "tickets:write:team", "tickets"]);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [editingTicket, setEditingTicket] = useState<Ticket | null>(null);
    const componentRef = useRef<HTMLDivElement>(null);

    // ===== TABLE STATE (Driven by SuperTable) ===== //
    const [tableState, setTableState] = useState({
        pageIndex: 0,
        pageSize: 25,
        globalFilter: "",
        columnFilters: [] as { id: string; value: unknown }[],
        sorting: [{ id: "updated_at", desc: true }] as { id: string; desc: boolean }[],
    });

    // Confirmation Hook
    const { confirm, confirmationPopup } = useConfirmationPopup();

    // Helper to extract specific column filter value
    const getFilterValue = (id: string) => {
        const filter = tableState.columnFilters.find((f) => f.id === id);
        return filter ? (filter.value as string) : "";
    };

    // Server-side sorting (sort_by/sort_order contract)
    const sortParam = tableState.sorting[0];
    const sortByParam = sortParam?.id;
    const sortOrderParam: "asc" | "desc" | undefined = sortParam
        ? (sortParam.desc ? "desc" : "asc")
        : undefined;

    // Data Fetching
    const { data: ticketData, isLoading, isError, refetch } = useTickets(
        tableState.pageIndex + 1, // API is 1-indexed
        tableState.pageSize,
        tableState.globalFilter,
        getFilterValue("status"),
        getFilterValue("priority"),
        getFilterValue("type"),
        getFilterValue("assigned_agent"),
        sortByParam,
        sortOrderParam
    );

    const deleteMutation = useDeleteTicket();
    const bulkDeleteMutation = useBulkDeleteTickets();
    const bulkAssignMutation = useBulkAssignTickets();
    const bulkUpdateMutation = useBulkUpdateTickets();

    const tickets = ticketData?.data?.tickets || [];
    const totalTickets = ticketData?.data?.total || 0;

    // Handlers
    const handleEdit = (ticket: Ticket) => setEditingTicket(ticket);
    const handleDeleteClick = (ticket: Ticket) => {
        confirm({
            variant: "danger",
            title: text.deleteConfirm.title,
            description: formatText(text.deleteConfirm.description, { code: ticket.ticket_code ?? "" }),
            confirmText: text.deleteConfirm.confirm,
            onConfirm: async () => {
                try {
                    await deleteMutation.mutateAsync(ticket.id);
                    notify.success(toasts.success, { description: toasts.deleted });
                } catch (error: any) {
                    notify.error(toasts.error, { description: error.message || toasts.deleteFailed });
                }
            },
        });
    };

    const handleBulkDelete = async (selectedTickets: Ticket[], clearSelection: () => void) => {
        try {
            const res = await bulkDeleteMutation.mutateAsync(selectedTickets.map((t) => t.id));
            const { succeeded, failed } = res.data;
            clearSelection();
            if (succeeded.length > 0) {
                notify.success(toasts.success, { description: pluralText(toasts.bulkDeleted, succeeded.length) });
            }
            if (failed.length > 0) {
                notify.error(toasts.error, { description: pluralText(toasts.bulkDeleteFailed, failed.length) });
            }
        } catch (error: any) {
            notify.error(toasts.error, { description: error?.message || toasts.deleteManyFailed });
        }
    };

    const handleBulkAssign = async (selectedTickets: Ticket[], agentId: string, clearSelection: () => void) => {
        try {
            const res = await bulkAssignMutation.mutateAsync({
                ticketIds: selectedTickets.map((t) => t.id),
                assignedAgentId: agentId,
            });
            const { succeeded, failed } = res.data;
            clearSelection();
            if (succeeded.length > 0) {
                notify.success(toasts.success, { description: pluralText(toasts.bulkAssigned, succeeded.length) });
            }
            if (failed.length > 0) {
                notify.error(toasts.error, { description: pluralText(toasts.bulkAssignFailed, failed.length) });
            }
        } catch (error: any) {
            notify.error(toasts.error, { description: error?.message || toasts.assignManyFailed });
        }
    };

    const handleBulkStatusChange = async (selectedTickets: Ticket[], status: TicketStatus, clearSelection: () => void) => {
        try {
            const res = await bulkUpdateMutation.mutateAsync({
                ticketIds: selectedTickets.map((t) => t.id),
                data: { status },
            });
            const { succeeded, failed } = res.data;
            clearSelection();
            if (succeeded.length > 0) {
                notify.success(toasts.success, { description: pluralText(toasts.bulkUpdated, succeeded.length) });
            }
            if (failed.length > 0) {
                notify.error(toasts.error, { description: pluralText(toasts.bulkUpdateFailed, failed.length) });
            }
        } catch (error: any) {
            notify.error(toasts.error, { description: error?.message || toasts.updateManyFailed });
        }
    };

    const handleTableStateChange = (state: SuperTableState) => {
        setTableState({
            pageIndex: state.pagination.pageIndex,
            pageSize: state.pagination.pageSize,
            globalFilter: state.globalFilter,
            columnFilters: state.columnFilters,
            sorting: state.sorting || [],
        });
    };

    const handleExportRequest = async (params: { format: "csv" | "excel", currentState: SuperTableState }) => {
        try {
            const search = params.currentState.globalFilter;
            const status = getFilterValue("status");
            const priority = getFilterValue("priority");
            const type = getFilterValue("type");
            const agentId = getFilterValue("assigned_agent");

            const LIMIT_PER_PAGE = 100;
            let allData: any[] = [];
            let currentPage = 1;
            let totalPages = 1;

            do {
                const urlParams = new URLSearchParams();
                urlParams.set("page", String(currentPage));
                urlParams.set("limit", String(LIMIT_PER_PAGE));
                if (search) urlParams.set("search", search);
                if (status) urlParams.set("status", status);
                if (priority) urlParams.set("priority", priority);
                if (type) urlParams.set("type", type);
                if (agentId) urlParams.set("assigned_agent_id", agentId);
                if (sortByParam) {
                    urlParams.set("sort_by", sortByParam);
                    urlParams.set("sort_order", sortOrderParam ?? "asc");
                }
                
                const response = await fetch(
                    `/api/proxy/tickets?${urlParams.toString()}`,
                    { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" } }
                );
                const data = await response.json();
                
                const items = data?.data?.tickets || [];
                totalPages = data?.data?.total_pages || 1;
                allData = [...allData, ...items];
                currentPage++;
                
            } while (currentPage <= totalPages);
            
            return allData;
        } catch (err) {
            console.error("Export error:", err);
            return [];
        }
    };

    // Legacy Print (Will be updated in Task 3)
    const handlePrint = useReactToPrint({
        contentRef: componentRef,
        documentTitle: nav("Tickets"),
    });

    const printableColumns = [
        { header: text.columns.id, accessorKey: "ticket_code" },
        { header: text.columns.subject, accessorKey: "subject" },
        {
            header: text.columns.priority,
            accessorKey: "priority",
            cell: (item: any) => valueLabel(text.priorities, item.priority) || "-",
        },
        {
            header: text.columns.status,
            accessorKey: "status",
            cell: (item: any) => valueLabel(text.statuses, item.status) || "-",
        },
        {
            header: text.columns.agent,
            accessorKey: "assigned_agent",
            cell: (item: any) => item.assigned_agent?.fullname || "-"
        },
    ];

    return (
        <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
            <PageHeader
                title={nav("Tickets")}
                breadcrumbs={[{ label: nav("Support") }, { label: nav("Tickets") }]}
            />

            <div className="w-full overflow-x-auto">
                <TicketTable
                    tickets={tickets}
                    isLoading={isLoading}
                    isError={isError}
                    onRetry={() => refetch()}
                    onAdd={() => setIsAddModalOpen(true)}
                    rowCount={totalTickets}
                    onStateChange={handleTableStateChange}
                    onExportRequest={handleExportRequest}
                    onEdit={handleEdit}
                    onDelete={handleDeleteClick}
                    onBulkDelete={handleBulkDelete}
                    isBulkDeleting={bulkDeleteMutation.isPending}
                    onBulkAssign={handleBulkAssign}
                    isBulkAssigning={bulkAssignMutation.isPending}
                    onBulkStatusChange={handleBulkStatusChange}
                    isBulkChangingStatus={bulkUpdateMutation.isPending}
                    renderTopLeftToolbar={() => (
                        <>
                            {/* Desktop */}
                            <div className="hidden md:flex gap-2">
                                {canWrite && (
                                    <AppButton
                                        onClick={() => setIsAddModalOpen(true)}
                                        startIcon={<Plus size={16} />}
                                    >
                                        {text.add}
                                    </AppButton>
                                )}
                                <AppButton
                                    variantStyle="outline"
                                    onClick={handlePrint}
                                    startIcon={<Printer size={16} />}
                                >
                                    {text.printPdf}
                                </AppButton>
                            </div>

                            {/* Mobile — icon only, ukuran w-9 h-9 */}
                            <div className="flex md:hidden gap-2">
                                {canWrite && (
                                    <button
                                        onClick={() => setIsAddModalOpen(true)}
                                        className="flex items-center justify-center w-9 h-9 rounded-md bg-[#5479EE] text-white hover:bg-[#3F66E0] transition-colors"
                                    >
                                        <Plus size={16} />
                                    </button>
                                )}
                                <button
                                    onClick={handlePrint}
                                    className="flex items-center justify-center w-9 h-9 rounded-md border border-[#5479EE] text-[#5479EE] hover:bg-blue-50 transition-colors"
                                >
                                    <Printer size={16} />
                                </button>
                            </div>
                        </>
                    )}
                />
            </div>

            {/* Modals */}
            <AddTicketModal
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
            />

            <EditTicketModal
                isOpen={!!editingTicket}
                onClose={() => setEditingTicket(null)}
                ticket={editingTicket}
            />

            <div style={{ display: "none" }}>
                <PrintableTable
                    ref={componentRef}
                    title={nav("Tickets")}
                    data={tickets}
                    columns={printableColumns}
                />
            </div>
            {confirmationPopup}
        </div>
    );
}