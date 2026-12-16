"use client";

import { useMemo, useState } from "react";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperTable, MRT_ColumnDef } from "@/components/ui/super-table";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { TicketCategory } from "@/lib/types/TicketSettings";
import {
    useTicketCategories,
    useCreateTicketCategory,
    useUpdateTicketCategory,
    useDeleteTicketCategory,
} from "@/lib/hooks/useTicketCategories";

export default function CategoriesSettingsTab() {
    const { t } = useT();
    const text = t.ticketSettings.categories;
    const common = t.ticketSettings.common;
    const { data, isLoading, isError, refetch } = useTicketCategories();
    const categories = data?.data?.data || [];
    const createMutation = useCreateTicketCategory();
    const updateMutation = useUpdateTicketCategory();
    const deleteMutation = useDeleteTicketCategory();

    const [editingId, setEditingId] = useState<string | null>(null);
    const [newName, setNewName] = useState("");
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

    const resetForm = () => {
        setEditingId(null);
        setNewName("");
    };

    const handleEdit = (category: TicketCategory) => {
        setEditingId(category.id);
        setNewName(category.name);
    };

    const handleSave = async () => {
        if (!newName.trim()) {
            notify.warning(common.validationTitle, { description: text.nameRequired });
            return;
        }
        try {
            if (editingId) {
                await updateMutation.mutateAsync({ id: editingId, data: { name: newName.trim() } });
                notify.success(text.updated);
            } else {
                await createMutation.mutateAsync({ name: newName.trim() });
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

    const columns = useMemo<MRT_ColumnDef<TicketCategory>[]>(
        () => [
            {
                accessorKey: "name",
                header: common.name,
            },
        ],
        [common]
    );

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6">
            <p className="text-sm text-gray-500">{text.description}</p>

            <div className="flex gap-3 max-w-md">
                <AppInput
                    isBgWhite
                    fullWidth
                    placeholder={text.placeholder}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                />
                <AppButton
                    onClick={handleSave}
                    disabled={createMutation.isPending || updateMutation.isPending}
                    startIcon={editingId ? undefined : <Plus size={16} />}
                >
                    {editingId ? common.save : common.add}
                </AppButton>
                {editingId && (
                    <AppButton variantStyle="outline" onClick={resetForm}>
                        {common.cancel}
                    </AppButton>
                )}
            </div>

            <SuperTable<TicketCategory>
                entityLabel={text.entity}
                searchPlaceholder={text.searchPlaceholder}
                tableId="ticket-categories-table"
                urlKey="cats"
                columns={columns}
                data={categories}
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
                        icon={Tags}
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
