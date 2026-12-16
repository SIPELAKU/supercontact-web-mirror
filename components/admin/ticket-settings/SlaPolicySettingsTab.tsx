"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Timer, Trash2 } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperTable, MRT_ColumnDef } from "@/components/ui/super-table";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import {
    useTicketSlaPolicies,
    useCreateTicketSlaPolicy,
    useUpdateTicketSlaPolicy,
    useDeleteTicketSlaPolicy,
} from "@/lib/hooks/useTicketSlaPolicies";
import { useTicketCategories } from "@/lib/hooks/useTicketCategories";
import { useBusinessHours } from "@/lib/hooks/useBusinessHours";
import { TicketSlaPolicy, TicketSlaPriority } from "@/lib/types/TicketSettings";
import { slaTargetTime } from "./slaTargetTime";

/** In the order the priority select shows them. */
const PRIORITIES: TicketSlaPriority[] = ["Urgent", "High", "Medium", "Low"];

export default function SlaPolicySettingsTab() {
    const { t } = useT();
    const text = t.ticketSettings.slaPolicies;
    const common = t.ticketSettings.common;
    const slaText = t.ticketSettings.sla;
    const { data, isLoading, isError, refetch } = useTicketSlaPolicies();
    const policies = data?.data?.data || [];
    const { data: categoriesData } = useTicketCategories();
    const categories = categoriesData?.data?.data || [];
    const { data: calendarsData } = useBusinessHours();
    const calendars = calendarsData?.data?.data || [];

    const createMutation = useCreateTicketSlaPolicy();
    const updateMutation = useUpdateTicketSlaPolicy();
    const deleteMutation = useDeleteTicketSlaPolicy();

    const [editingId, setEditingId] = useState<string | null>(null);
    const [name, setName] = useState("");
    const [priority, setPriority] = useState<TicketSlaPriority | "">("");
    const [categoryId, setCategoryId] = useState("");
    const [firstResponseMinutes, setFirstResponseMinutes] = useState("60");
    const [resolutionMinutes, setResolutionMinutes] = useState("480");
    const [calendarId, setCalendarId] = useState("");
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

    const resetForm = () => {
        setEditingId(null);
        setName("");
        setPriority("");
        setCategoryId("");
        setFirstResponseMinutes("60");
        setResolutionMinutes("480");
        setCalendarId("");
    };

    const handleEdit = (policy: TicketSlaPolicy) => {
        setEditingId(policy.id);
        setName(policy.name);
        setPriority(policy.priority || "");
        setCategoryId(policy.category_id || "");
        setFirstResponseMinutes(String(policy.first_response_target_minutes));
        setResolutionMinutes(String(policy.resolution_target_minutes));
        setCalendarId(policy.business_hours_calendar_id || "");
    };

    const handleSave = async () => {
        if (!name.trim()) {
            notify.warning(common.validationTitle, { description: slaText.nameRequired });
            return;
        }
        const firstResponse = Number(firstResponseMinutes);
        const resolution = Number(resolutionMinutes);
        if (!firstResponse || firstResponse <= 0 || !resolution || resolution <= 0) {
            notify.warning(common.validationTitle, { description: slaText.targetsInvalid });
            return;
        }
        const payload = {
            name: name.trim(),
            priority: priority || null,
            category_id: categoryId || null,
            first_response_target_minutes: firstResponse,
            resolution_target_minutes: resolution,
            business_hours_calendar_id: calendarId || null,
        };
        try {
            if (editingId) {
                await updateMutation.mutateAsync({ id: editingId, data: payload });
                notify.success(slaText.updated);
            } else {
                await createMutation.mutateAsync(payload);
                notify.success(slaText.added);
            }
            resetForm();
        } catch (error: any) {
            notify.error(common.errorTitle, { description: error.message });
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            await deleteMutation.mutateAsync(deleteTarget.id);
            notify.success(slaText.removed);
            setDeleteTarget(null);
        } catch (error: any) {
            notify.error(common.errorTitle, { description: error.message });
        }
    };

    const columns = useMemo<MRT_ColumnDef<TicketSlaPolicy>[]>(
        () => [
            {
                accessorKey: "name",
                header: common.name,
            },
            {
                id: "priority",
                accessorFn: (row) => row.priority || common.any,
                header: common.priority,
            },
            {
                id: "category",
                accessorFn: (row) =>
                    categories.find((c) => c.id === row.category_id)?.name || common.any,
                header: common.category,
            },
            {
                id: "first_response",
                accessorFn: (row) => row.first_response_target_minutes,
                header: text.firstResponse,
                Cell: ({ row }) => <>{slaTargetTime(row.original.first_response_target_minutes, slaText)}</>,
            },
            {
                id: "resolution",
                accessorFn: (row) => row.resolution_target_minutes,
                header: text.resolution,
                Cell: ({ row }) => <>{slaTargetTime(row.original.resolution_target_minutes, slaText)}</>,
            },
        ],
        [categories, text, common, slaText]
    );

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6">
            <p className="text-sm text-gray-500 max-w-2xl">{text.description}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-500">{common.name}</label>
                    <AppInput
                        isBgWhite
                        fullWidth
                        placeholder={text.namePlaceholder}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-500">{common.priority}</label>
                    <AppSelect
                        isBgWhite
                        fullWidth
                        placeholder={common.any}
                        value={priority}
                        options={PRIORITIES.map((value) => ({ value, label: t.tickets.priorities[value] }))}
                        onChange={(e) => setPriority(e.target.value as TicketSlaPriority)}
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-500">{common.category}</label>
                    <AppSelect
                        isBgWhite
                        fullWidth
                        placeholder={common.any}
                        value={categoryId}
                        options={categories.map((c) => ({ value: c.id, label: c.name }))}
                        onChange={(e) => setCategoryId(e.target.value as string)}
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-500">{text.firstResponseMinutes}</label>
                    <AppInput
                        isBgWhite
                        fullWidth
                        type="number"
                        value={firstResponseMinutes}
                        onChange={(e) => setFirstResponseMinutes(e.target.value)}
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-500">{text.resolutionMinutes}</label>
                    <AppInput
                        isBgWhite
                        fullWidth
                        type="number"
                        value={resolutionMinutes}
                        onChange={(e) => setResolutionMinutes(e.target.value)}
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-500">{text.businessHours}</label>
                    <div className="flex gap-2">
                        <AppSelect
                            isBgWhite
                            fullWidth
                            placeholder="24/7"
                            value={calendarId}
                            options={calendars.map((c) => ({ value: c.id, label: c.name }))}
                            onChange={(e) => setCalendarId(e.target.value as string)}
                        />
                        {editingId && (
                            <AppButton variantStyle="outline" onClick={resetForm}>
                                {common.cancel}
                            </AppButton>
                        )}
                        <AppButton
                            onClick={handleSave}
                            disabled={createMutation.isPending || updateMutation.isPending}
                            startIcon={editingId ? undefined : <Plus size={16} />}
                        >
                            {editingId ? common.save : common.add}
                        </AppButton>
                    </div>
                </div>
            </div>

            <SuperTable<TicketSlaPolicy>
                entityLabel={text.entity}
                searchPlaceholder={text.searchPlaceholder}
                tableId="ticket-sla-policies-table"
                urlKey="sla"
                columns={columns}
                data={policies}
                isLoading={isLoading}
                isError={isError}
                errorMessage={text.loadFailed}
                onRetry={() => refetch()}
                rowActions={[
                    {
                        id: "edit",
                        label: common.edit,
                        icon: <Pencil size={16} />,
                        onClick: (row) => handleEdit(row),
                    },
                    {
                        id: "delete",
                        label: common.delete,
                        icon: <Trash2 size={16} />,
                        destructive: true,
                        onClick: (row) => setDeleteTarget({ id: row.id, name: row.name }),
                    },
                ]}
                renderEmptyState={() => (
                    <EmptyState
                        icon={Timer}
                        title={text.empty}
                        description={text.emptyDescription}
                    />
                )}
                features={{          urlSync: true,
 columnFilters: false }}
            />

            <ConfirmationPopup
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleConfirmDelete}
                title={text.deleteTitle}
                description={formatText(common.deleteDescription, { name: deleteTarget?.name ?? "" })}
                confirmText={common.delete}
                cancelText={common.cancel}
                variant="danger"
                isLoading={deleteMutation.isPending}
            />
        </div>
    );
}
