"use client";

import { useMemo, useState } from "react";
import { ListChecks, Pencil, Plus, Trash2 } from "lucide-react";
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
    useTicketCustomFields,
    useCreateTicketCustomField,
    useUpdateTicketCustomField,
    useDeleteTicketCustomField,
} from "@/lib/hooks/useTicketCustomFields";
import {
    TicketCustomFieldDefinition,
    TicketCustomFieldType,
    TicketVisibilityClause,
    TicketVisibilityCondition,
    TicketVisibilityOp,
} from "@/lib/types/TicketSettings";

/** In the order the type select shows them. */
const FIELD_TYPES: TicketCustomFieldType[] = ["text", "number", "date", "boolean", "select"];

// Built-in ticket fields that a visibility clause can reference, with their known
// value sets (kept in sync with the FE source-of-truth unions in lib/types/Ticket.ts
// and the pickers in TicketForm.tsx). Their labels are in `tickets.form`.
const BUILTIN_CONDITION_FIELDS: { value: "type" | "priority" | "status"; options: string[] }[] = [
    { value: "type", options: ["Question", "Incident", "Problem", "Task"] },
    { value: "priority", options: ["Urgent", "High", "Medium", "Low"] },
    { value: "status", options: ["Open", "Pending", "On-hold", "In Progress", "Solved", "Closed"] },
];

const CONDITION_OPS: TicketVisibilityOp[] = ["eq", "neq", "in"];

// Serialize the builder's clause rows into the exact backend visibility_condition
// shape, or null when there are no complete clauses. `in` values become string[]
// (blanks dropped); eq/neq values become a single trimmed string.
function serializeConditions(
    clauses: TicketVisibilityClause[]
): TicketVisibilityCondition | null {
    const valid = clauses
        .map((c) => {
            if (c.op === "in") {
                const arr = (Array.isArray(c.value) ? c.value : [c.value])
                    .map((v) => String(v).trim())
                    .filter(Boolean);
                return { field: c.field, op: c.op, value: arr };
            }
            const single = Array.isArray(c.value) ? c.value[0] ?? "" : c.value;
            return { field: c.field, op: c.op, value: String(single).trim() };
        })
        .filter((c) =>
            Boolean(c.field) &&
            (c.op === "in" ? (c.value as string[]).length > 0 : c.value !== "")
        );
    return valid.length > 0 ? { all: valid } : null;
}

export default function CustomFieldsSettingsTab() {
    const { t } = useT();
    const text = t.ticketSettings.customFields;
    const common = t.ticketSettings.common;
    const { data, isLoading, isError, refetch } = useTicketCustomFields();
    const definitions = data?.data?.data || [];
    const createMutation = useCreateTicketCustomField();
    const updateMutation = useUpdateTicketCustomField();
    const deleteMutation = useDeleteTicketCustomField();

    const [editingId, setEditingId] = useState<string | null>(null);
    const [fieldKey, setFieldKey] = useState("");
    const [label, setLabel] = useState("");
    const [fieldType, setFieldType] = useState<TicketCustomFieldType>("text");
    const [selectOptions, setSelectOptions] = useState("");
    const [isRequired, setIsRequired] = useState(false);
    const [conditions, setConditions] = useState<TicketVisibilityClause[]>([]);
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);

    const resetForm = () => {
        setEditingId(null);
        setFieldKey("");
        setLabel("");
        setFieldType("text");
        setSelectOptions("");
        setIsRequired(false);
        setConditions([]);
    };

    const handleEdit = (definition: TicketCustomFieldDefinition) => {
        setEditingId(definition.id);
        setFieldKey(definition.field_key);
        setLabel(definition.label);
        setFieldType(definition.field_type);
        setSelectOptions((definition.select_options || []).join(", "));
        setIsRequired(definition.is_required);
        setConditions(
            (definition.visibility_condition?.all || []).map((c) => ({
                field: c.field,
                op: c.op,
                value: Array.isArray(c.value) ? [...c.value] : c.value,
            }))
        );
    };

    // Fields a clause can reference: the built-ins plus every OTHER custom field
    // (a field can't be conditioned on itself). Each carries its known value set so
    // the value control can offer a picker instead of free text where possible.
    const conditionFieldOptions = useMemo(() => {
        const builtins = BUILTIN_CONDITION_FIELDS.map((f) => ({ ...f, label: t.tickets.form[f.value] }));
        const custom = definitions
            .filter((d) => d.id !== editingId)
            .map((d) => ({
                value: d.field_key,
                label: formatText(common.customField, { label: d.label }),
                options: d.field_type === "select" ? d.select_options || [] : [],
            }));
        return [...builtins, ...custom];
    }, [definitions, editingId, t, common]);

    const knownOptionsFor = (fieldName: string): string[] =>
        conditionFieldOptions.find((o) => o.value === fieldName)?.options || [];

    const updateClause = (index: number, patch: Partial<TicketVisibilityClause>) =>
        setConditions((prev) => prev.map((c, i) => (i === index ? { ...c, ...patch } : c)));

    const addClause = () =>
        setConditions((prev) => [...prev, { field: "type", op: "eq", value: "" }]);

    const removeClause = (index: number) =>
        setConditions((prev) => prev.filter((_, i) => i !== index));

    // Changing the field resets the value (its valid options differ).
    const handleClauseFieldChange = (index: number, newField: string) =>
        updateClause(index, { field: newField, value: conditions[index].op === "in" ? [] : "" });

    // Switching to/from "is any of" coerces the value between string and string[].
    const handleClauseOpChange = (index: number, newOp: TicketVisibilityOp) => {
        const current = conditions[index];
        let value: string | string[];
        if (newOp === "in") {
            value = Array.isArray(current.value)
                ? current.value
                : current.value
                ? [current.value]
                : [];
        } else {
            value = Array.isArray(current.value) ? current.value[0] ?? "" : current.value;
        }
        updateClause(index, { op: newOp, value });
    };

    const handleSave = async () => {
        if (!fieldKey.trim() || !label.trim()) {
            notify.warning(common.validationTitle, { description: text.keyAndLabelRequired });
            return;
        }
        if (fieldType === "select" && !selectOptions.trim()) {
            notify.warning(common.validationTitle, { description: text.optionsRequired });
            return;
        }
        const parsedOptions =
            fieldType === "select"
                ? selectOptions.split(",").map((o) => o.trim()).filter(Boolean)
                : undefined;
        const visibilityCondition = serializeConditions(conditions);
        try {
            if (editingId) {
                // field_key and field_type are create-only in the backend PATCH schema.
                await updateMutation.mutateAsync({
                    id: editingId,
                    data: {
                        label: label.trim(),
                        select_options: parsedOptions,
                        is_required: isRequired,
                        visibility_condition: visibilityCondition,
                    },
                });
                notify.success(text.updated);
            } else {
                await createMutation.mutateAsync({
                    field_key: fieldKey.trim(),
                    label: label.trim(),
                    field_type: fieldType,
                    select_options: parsedOptions,
                    is_required: isRequired,
                    visibility_condition: visibilityCondition,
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

    const columns = useMemo<MRT_ColumnDef<TicketCustomFieldDefinition>[]>(
        () => [
            {
                accessorKey: "label",
                header: text.columns.label,
            },
            {
                accessorKey: "field_key",
                header: text.columns.key,
                Cell: ({ cell }) => (
                    <span className="font-mono text-xs">{cell.getValue<string>()}</span>
                ),
            },
            {
                accessorKey: "field_type",
                header: text.columns.type,
                Cell: ({ cell }) => (
                    <span className="capitalize">{cell.getValue<string>()}</span>
                ),
            },
            {
                id: "is_required",
                accessorFn: (row) => (row.is_required ? common.yes : common.no),
                header: common.required,
            },
        ],
        [text, common]
    );

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6">
            <p className="text-sm text-gray-500">{text.description}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-500">{text.fieldKey}</label>
                    <AppInput
                        isBgWhite
                        fullWidth
                        placeholder="order_id"
                        value={fieldKey}
                        disabled={!!editingId}
                        onChange={(e) => setFieldKey(e.target.value)}
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-500">{text.columns.label}</label>
                    <AppInput
                        isBgWhite
                        fullWidth
                        placeholder={text.labelPlaceholder}
                        value={label}
                        onChange={(e) => setLabel(e.target.value)}
                    />
                </div>
                <div className="space-y-1">
                    <label className="text-xs font-medium text-gray-500">{text.columns.type}</label>
                    <AppSelect
                        isBgWhite
                        fullWidth
                        value={fieldType}
                        options={FIELD_TYPES.map((type) => ({ value: type, label: text.types[type] }))}
                        disabled={!!editingId}
                        onChange={(e) => setFieldType(e.target.value as TicketCustomFieldType)}
                    />
                </div>
                {fieldType === "select" && (
                    <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500">{text.optionsLabel}</label>
                        <AppInput
                            isBgWhite
                            fullWidth
                            placeholder={text.optionsPlaceholder}
                            value={selectOptions}
                            onChange={(e) => setSelectOptions(e.target.value)}
                        />
                    </div>
                )}
                <div className="flex items-center h-10">
                    <label className="flex items-center gap-2 text-sm text-gray-600">
                        <input
                            type="checkbox"
                            checked={isRequired}
                            onChange={(e) => setIsRequired(e.target.checked)}
                            className="h-4 w-4"
                        />
                        {common.required}
                    </label>
                </div>
            </div>

            {/* Inc 4: optional visibility condition builder — AND over clauses. */}
            <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-4 space-y-3">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm font-medium text-gray-700">{text.conditions.title}</p>
                        <p className="text-xs text-gray-500">
                            {conditions.length === 0 ? text.conditions.none : text.conditions.some}
                        </p>
                    </div>
                    <AppButton variantStyle="outline" onClick={addClause} startIcon={<Plus size={14} />}>
                        {text.conditions.add}
                    </AppButton>
                </div>

                {conditions.map((clause, index) => {
                    const options = knownOptionsFor(clause.field);
                    const singleValue = Array.isArray(clause.value) ? clause.value[0] ?? "" : clause.value;
                    return (
                        <div key={index} className="flex flex-wrap items-center gap-2">
                            <div className="w-40">
                                <AppSelect
                                    isBgWhite
                                    fullWidth
                                    value={clause.field}
                                    options={conditionFieldOptions.map((o) => ({ value: o.value, label: o.label }))}
                                    onChange={(e) => handleClauseFieldChange(index, e.target.value as string)}
                                />
                            </div>
                            <div className="w-28">
                                <AppSelect
                                    isBgWhite
                                    fullWidth
                                    value={clause.op}
                                    options={CONDITION_OPS.map((op) => ({ value: op, label: text.conditions.ops[op] }))}
                                    onChange={(e) => handleClauseOpChange(index, e.target.value as TicketVisibilityOp)}
                                />
                            </div>
                            <div className="flex-1 min-w-[10rem]">
                                {clause.op === "in" ? (
                                    options.length > 0 ? (
                                        <div className="flex flex-wrap gap-2">
                                            {options.map((opt) => {
                                                const selected = Array.isArray(clause.value) ? clause.value : [];
                                                const checked = selected.includes(opt);
                                                return (
                                                    <label
                                                        key={opt}
                                                        className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2 py-1 text-sm text-gray-600"
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            className="h-3.5 w-3.5"
                                                            checked={checked}
                                                            onChange={(e) =>
                                                                updateClause(index, {
                                                                    value: e.target.checked
                                                                        ? [...selected, opt]
                                                                        : selected.filter((v) => v !== opt),
                                                                })
                                                            }
                                                        />
                                                        {opt}
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <AppInput
                                            isBgWhite
                                            fullWidth
                                            placeholder={text.conditions.listPlaceholder}
                                            value={Array.isArray(clause.value) ? clause.value.join(", ") : clause.value}
                                            onChange={(e) =>
                                                updateClause(index, {
                                                    value: e.target.value.split(",").map((s) => s.trim()),
                                                })
                                            }
                                        />
                                    )
                                ) : options.length > 0 ? (
                                    <AppSelect
                                        isBgWhite
                                        fullWidth
                                        placeholder={text.conditions.choosePlaceholder}
                                        value={singleValue}
                                        options={options.map((o) => ({ value: o, label: o }))}
                                        onChange={(e) => updateClause(index, { value: e.target.value as string })}
                                    />
                                ) : (
                                    <AppInput
                                        isBgWhite
                                        fullWidth
                                        placeholder={text.conditions.valuePlaceholder}
                                        value={singleValue}
                                        onChange={(e) => updateClause(index, { value: e.target.value })}
                                    />
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => removeClause(index)}
                                className="text-gray-300 hover:text-red-500"
                                aria-label={text.conditions.remove}
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    );
                })}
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
                    {editingId ? common.save : common.add}
                </AppButton>
            </div>

            <SuperTable<TicketCustomFieldDefinition>
                entityLabel={text.entity}
                searchPlaceholder={text.searchPlaceholder}
                tableId="ticket-custom-fields-table"
                urlKey="fields"
                columns={columns}
                data={definitions}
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
                        onClick: (row) => setDeleteTarget({ id: row.id, label: row.label }),
                    },
                ]}
                renderEmptyState={() => (
                    <EmptyState
                        icon={ListChecks}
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
                description={formatText(text.deleteDescription, { name: deleteTarget?.label ?? "" })}
                confirmText={common.delete}
                cancelText={common.cancel}
                variant="danger"
                isLoading={deleteMutation.isPending}
            />
        </div>
    );
}
