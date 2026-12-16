"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, LayoutList, Pencil, Plus, Trash2 } from "lucide-react";
import { Switch } from "@mui/material";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText, pluralText } from "@/lib/utils/language";
import {
    useCreateTicketForm,
    useDeleteTicketForm,
    useTicketForms,
    useUpdateTicketForm,
} from "@/lib/hooks/useTicketForms";
import { useTicketCustomFields } from "@/lib/hooks/useTicketCustomFields";
import type {
    TicketFormDefinition,
    TicketFormFieldLayoutItem,
} from "@/lib/api/ticket-forms";

// Built-in ticket fields a form's layout can reference (kept in sync with the
// pickers in TicketForm.tsx / lib/types/Ticket.ts). Their labels are in
// `tickets.form`.
const BUILTIN_FORM_FIELDS = ["subject", "description", "type", "priority", "status"] as const;

export default function TicketFormsSettingsTab() {
    const { t } = useT();
    const text = t.ticketSettings.ticketForms;
    const common = t.ticketSettings.common;
    const { data: forms = [], isLoading } = useTicketForms();
    const { data: customFieldData } = useTicketCustomFields();
    const customFieldDefs = customFieldData?.data?.data || [];

    const createMutation = useCreateTicketForm();
    const updateMutation = useUpdateTicketForm();
    const deleteMutation = useDeleteTicketForm();

    const [editingId, setEditingId] = useState<string | null>(null);
    const [name, setName] = useState("");
    const [isActive, setIsActive] = useState(true);
    const [displayOrder, setDisplayOrder] = useState("0");
    const [layout, setLayout] = useState<TicketFormFieldLayoutItem[]>([]);
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

    // All fields the layout can reference: built-ins + every tenant custom field.
    const fieldOptions = useMemo(() => {
        const builtins = BUILTIN_FORM_FIELDS.map((value) => ({
            value: value as string,
            label: t.tickets.form[value],
        }));
        const custom = customFieldDefs.map((d: any) => ({
            value: d.field_key as string,
            label: formatText(common.customField, { label: d.label }),
        }));
        return [...builtins, ...custom];
    }, [customFieldDefs, t, common]);

    const labelForField = (field: string) =>
        fieldOptions.find((o) => o.value === field)?.label || field;

    const resetForm = () => {
        setEditingId(null);
        setName("");
        setIsActive(true);
        setDisplayOrder("0");
        setLayout([]);
    };

    const handleEdit = (form: TicketFormDefinition) => {
        setEditingId(form.id);
        setName(form.name);
        setIsActive(form.is_active);
        setDisplayOrder(String(form.display_order ?? 0));
        setLayout((form.field_layout || []).map((f) => ({ field: f.field, required: !!f.required })));
    };

    // --- Field-layout editor ---
    const addRow = () =>
        setLayout((prev) => [
            ...prev,
            { field: fieldOptions[0]?.value || "subject", required: false },
        ]);

    const updateRow = (index: number, patch: Partial<TicketFormFieldLayoutItem>) =>
        setLayout((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));

    const removeRow = (index: number) =>
        setLayout((prev) => prev.filter((_, i) => i !== index));

    const moveRow = (index: number, dir: -1 | 1) =>
        setLayout((prev) => {
            const next = [...prev];
            const target = index + dir;
            if (target < 0 || target >= next.length) return prev;
            [next[index], next[target]] = [next[target], next[index]];
            return next;
        });

    const handleSave = async () => {
        if (!name.trim()) {
            notify.warning(common.validationTitle, { description: text.nameRequired });
            return;
        }
        if (layout.length === 0) {
            notify.warning(common.validationTitle, { description: text.fieldRequired });
            return;
        }
        const parsedOrder = Number.parseInt(displayOrder, 10);
        const payload = {
            name: name.trim(),
            is_active: isActive,
            display_order: Number.isNaN(parsedOrder) ? 0 : parsedOrder,
            field_layout: layout.map((f) => ({ field: f.field, required: !!f.required })),
        };
        try {
            if (editingId) {
                await updateMutation.mutateAsync({ id: editingId, data: payload });
                notify.success(text.updated);
            } else {
                await createMutation.mutateAsync(payload);
                notify.success(text.created);
            }
            resetForm();
        } catch (error: any) {
            // Surfaces the friendly 409 dup-name message from the API layer.
            notify.error(common.errorTitle, { description: error?.message || text.saveFailed });
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            await deleteMutation.mutateAsync(deleteTarget.id);
            notify.success(text.deleted);
            if (editingId === deleteTarget.id) resetForm();
            setDeleteTarget(null);
        } catch (error: any) {
            notify.error(common.errorTitle, { description: error?.message || text.deleteFailed });
        }
    };

    return (
        <div className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">{text.description}</p>

            {/* Editor */}
            <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50/60 p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500">{text.formName}</label>
                        <AppInput
                            isBgWhite
                            fullWidth
                            placeholder={text.namePlaceholder}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500">{text.displayOrder}</label>
                        <AppInput
                            isBgWhite
                            fullWidth
                            type="number"
                            placeholder="0"
                            value={displayOrder}
                            onChange={(e) => setDisplayOrder(e.target.value)}
                        />
                    </div>
                    <div className="flex items-end">
                        <label className="flex h-10 items-center gap-2 text-sm text-gray-700">
                            <Switch
                                size="small"
                                checked={isActive}
                                onChange={(e) => setIsActive(e.target.checked)}
                                inputProps={{ "aria-label": text.activeSwitch }}
                            />
                            {common.active}
                        </label>
                    </div>
                </div>

                {/* Field-layout editor */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-gray-700">{text.fields}</p>
                        <AppButton variantStyle="outline" onClick={addRow} startIcon={<Plus size={14} />}>
                            {text.addField}
                        </AppButton>
                    </div>

                    {layout.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-gray-200 bg-white px-3 py-4 text-center text-xs text-gray-400">
                            {text.noFields}
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {layout.map((row, index) => (
                                <div
                                    key={index}
                                    className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-white p-2"
                                >
                                    <span className="w-5 text-center text-xs font-medium text-gray-400">
                                        {index + 1}
                                    </span>
                                    <div className="min-w-[12rem] flex-1">
                                        <AppSelect
                                            isBgWhite
                                            fullWidth
                                            value={row.field}
                                            options={fieldOptions}
                                            onChange={(e) =>
                                                updateRow(index, { field: e.target.value as string })
                                            }
                                        />
                                    </div>
                                    <label className="flex items-center gap-1.5 text-sm text-gray-600">
                                        <input
                                            type="checkbox"
                                            className="h-4 w-4"
                                            checked={!!row.required}
                                            onChange={(e) =>
                                                updateRow(index, { required: e.target.checked })
                                            }
                                        />
                                        {common.required}
                                    </label>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => moveRow(index, -1)}
                                            disabled={index === 0}
                                            className="text-gray-300 hover:text-gray-700 disabled:opacity-30"
                                            aria-label={text.moveUp}
                                        >
                                            <ArrowUp size={16} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => moveRow(index, 1)}
                                            disabled={index === layout.length - 1}
                                            className="text-gray-300 hover:text-gray-700 disabled:opacity-30"
                                            aria-label={text.moveDown}
                                        >
                                            <ArrowDown size={16} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => removeRow(index)}
                                            className="text-gray-300 hover:text-red-500"
                                            aria-label={text.removeField}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex items-center justify-end gap-3">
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
                        {editingId ? text.saveForm : text.addForm}
                    </AppButton>
                </div>
            </div>

            {/* List */}
            {isLoading ? (
                <p className="text-sm text-gray-400">{text.loading}</p>
            ) : forms.length === 0 ? (
                <EmptyState
                    icon={LayoutList}
                    title={text.empty}
                    description={text.emptyDescription}
                />
            ) : (
                <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                    {forms
                        .slice()
                        .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
                        .map((form) => (
                            <li
                                key={form.id}
                                className="flex items-center justify-between gap-3 px-4 py-3"
                            >
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="truncate text-sm font-medium text-gray-900">
                                            {form.name}
                                        </span>
                                        <span
                                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                                form.is_active
                                                    ? "bg-emerald-50 text-emerald-700"
                                                    : "bg-gray-100 text-gray-500"
                                            }`}
                                        >
                                            {form.is_active ? common.active : common.inactive}
                                        </span>
                                    </div>
                                    <p className="mt-0.5 truncate text-xs text-gray-400">
                                        {pluralText(text.summary, (form.field_layout || []).length, undefined, {
                                            order: form.display_order ?? 0,
                                        })}
                                        {form.field_layout?.length
                                            ? ` · ${form.field_layout
                                                  .map((f) => labelForField(f.field))
                                                  .join(", ")}`
                                            : ""}
                                    </p>
                                </div>
                                <div className="flex shrink-0 gap-2">
                                    <button
                                        onClick={() => handleEdit(form)}
                                        className="text-gray-300 hover:text-gray-700"
                                        aria-label={text.editForm}
                                    >
                                        <Pencil size={16} />
                                    </button>
                                    <button
                                        onClick={() =>
                                            setDeleteTarget({ id: form.id, name: form.name })
                                        }
                                        className="text-gray-300 hover:text-red-500"
                                        aria-label={text.deleteForm}
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </li>
                        ))}
                </ul>
            )}

            <ConfirmationPopup
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleConfirmDelete}
                title={text.deleteTitle}
                description={formatText(text.deleteDescription, { name: deleteTarget?.name ?? "" })}
                confirmText={common.delete}
                cancelText={common.cancel}
                variant="danger"
                isLoading={deleteMutation.isPending}
            />
        </div>
    );
}
