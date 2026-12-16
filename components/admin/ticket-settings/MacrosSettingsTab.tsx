"use client";

import { useMemo, useState } from "react";
import { MessageSquare, Pencil, Plus, Trash2 } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperTable, MRT_ColumnDef } from "@/components/ui/super-table";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { richText } from "@/lib/utils/richText";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { TicketMacro } from "@/lib/types/TicketSettings";
import {
    useTicketMacros,
    useCreateTicketMacro,
    useUpdateTicketMacro,
    useDeleteTicketMacro,
} from "@/lib/hooks/useTicketMacros";

/** In the order the two selects show them, after "No change". */
const STATUSES = ["Open", "Pending", "On-hold", "In Progress", "Solved", "Closed"] as const;
const PRIORITIES = ["Urgent", "High", "Medium", "Low"] as const;

export default function MacrosSettingsTab() {
    const { t } = useT();
    const text = t.ticketSettings.macros;
    const common = t.ticketSettings.common;
    const { data, isLoading, isError, refetch } = useTicketMacros();
    const macros = data?.data?.data || [];
    const createMutation = useCreateTicketMacro();
    const updateMutation = useUpdateTicketMacro();
    const deleteMutation = useDeleteTicketMacro();

    const [editingId, setEditingId] = useState<string | null>(null);
    const [name, setName] = useState("");
    const [bodyTemplate, setBodyTemplate] = useState("");
    const [statusChange, setStatusChange] = useState("");
    const [priorityChange, setPriorityChange] = useState("");
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

    const statusOptions = [
        { value: "", label: text.noChange },
        ...STATUSES.map((value) => ({ value: value as string, label: t.tickets.statuses[value] })),
    ];
    const priorityOptions = [
        { value: "", label: text.noChange },
        ...PRIORITIES.map((value) => ({ value: value as string, label: t.tickets.priorities[value] })),
    ];

    const resetForm = () => {
        setEditingId(null);
        setName("");
        setBodyTemplate("");
        setStatusChange("");
        setPriorityChange("");
    };

    const handleEdit = (macro: TicketMacro) => {
        setEditingId(macro.id);
        setName(macro.name);
        setBodyTemplate(macro.body_template);
        setStatusChange(macro.field_changes?.status || "");
        setPriorityChange(macro.field_changes?.priority || "");
    };

    const handleSave = async () => {
        if (!name.trim() || !bodyTemplate.trim()) {
            notify.warning(common.validationTitle, { description: text.nameAndBodyRequired });
            return;
        }
        const field_changes: Record<string, any> = {};
        if (statusChange) field_changes.status = statusChange;
        if (priorityChange) field_changes.priority = priorityChange;

        try {
            if (editingId) {
                await updateMutation.mutateAsync({
                    id: editingId,
                    data: {
                        name: name.trim(),
                        body_template: bodyTemplate.trim(),
                        field_changes,
                    },
                });
                notify.success(text.updated);
            } else {
                await createMutation.mutateAsync({
                    name: name.trim(),
                    body_template: bodyTemplate.trim(),
                    field_changes,
                });
                notify.success(text.added);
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
            notify.success(text.removed);
            setDeleteTarget(null);
        } catch (error: any) {
            notify.error(common.errorTitle, { description: error.message });
        }
    };

    const columns = useMemo<MRT_ColumnDef<TicketMacro>[]>(
        () => [
            {
                accessorKey: "name",
                header: common.name,
            },
            {
                accessorKey: "body_template",
                header: text.columns.replyBody,
                Cell: ({ cell }) => (
                    <div className="max-w-md truncate" title={cell.getValue<string>()}>
                        {cell.getValue<string>()}
                    </div>
                ),
            },
        ],
        [text, common]
    );

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6">
            <p className="text-sm text-gray-500 max-w-2xl">
                {richText(text.description, {
                    ticketCode: <code className="bg-gray-100 px-1 rounded">{"{{ticket_code}}"}</code>,
                    customerName: <code className="bg-gray-100 px-1 rounded">{"{{customer_name}}"}</code>,
                    agentName: <code className="bg-gray-100 px-1 rounded">{"{{agent_name}}"}</code>,
                })}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                    <label className="text-xs font-medium text-gray-500">{text.replyBody}</label>
                    <textarea
                        value={bodyTemplate}
                        onChange={(e) => setBodyTemplate(e.target.value)}
                        placeholder={text.replyBodyPlaceholder}
                        className="w-full min-h-[80px] bg-[#FAFAF6] p-2 rounded-lg border border-gray-200 focus:border-primary resize-none text-sm focus:outline-none"
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-500">{text.setStatus}</label>
                    <AppSelect
                        isBgWhite
                        fullWidth
                        value={statusChange}
                        options={statusOptions}
                        onChange={(e) => setStatusChange(e.target.value as string)}
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-500">{text.setPriority}</label>
                    <AppSelect
                        isBgWhite
                        fullWidth
                        value={priorityChange}
                        options={priorityOptions}
                        onChange={(e) => setPriorityChange(e.target.value as string)}
                    />
                </div>
            </div>

            <div className="flex justify-end gap-2">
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
                    {editingId ? text.saveChanges : text.add}
                </AppButton>
            </div>

            <SuperTable<TicketMacro>
                entityLabel={text.entity}
                searchPlaceholder={text.searchPlaceholder}
                tableId="ticket-macros-table"
                urlKey="macros"
                columns={columns}
                data={macros}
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
                        icon={MessageSquare}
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
