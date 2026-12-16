"use client";

import { useEffect, useMemo, useState } from "react";
import { Switch } from "@mui/material";
import { Pencil, Plus, Trash2, Zap } from "lucide-react";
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
    useTicketAutomationRules,
    useCreateTicketAutomationRule,
    useUpdateTicketAutomationRule,
    useDeleteTicketAutomationRule,
    useAutoCloseSetting,
    useUpdateAutoCloseSetting,
} from "@/lib/hooks/useTicketAutomationRules";
import { useAssignableAgents } from "@/lib/hooks/useTickets";
import {
    TicketAutomationAction,
    TicketAutomationRule,
    TicketAutomationTriggerType,
    TicketConditionClause,
    TicketConditionOp,
} from "@/lib/types/TicketAutomation";

// The lists below are in the order their select shows them. Labels are in
// `ticketSettings.automation`, those of the fields in `tickets.form`.
const TRIGGERS: TicketAutomationTriggerType[] = ["on_create", "on_update", "time_based"];
const CONDITION_FIELDS = ["priority", "status"] as const;
const CONDITION_OPS: TicketConditionOp[] = ["eq", "neq", "in", "changed_to", "changed_from"];

const PRIORITY_VALUES = ["Urgent", "High", "Medium", "Low"];
const STATUS_VALUES = ["Open", "Pending", "On-hold", "In Progress", "Solved", "Closed"];

const ACTION_TYPES: TicketAutomationAction["type"][] = ["assign", "tag", "notify", "change_status"];

function valueOptionsForField(field: string): string[] {
    if (field === "priority") return PRIORITY_VALUES;
    if (field === "status") return STATUS_VALUES;
    return [];
}

function emptyCondition(): TicketConditionClause {
    return { field: "priority", op: "eq", value: "High" };
}

function emptyAction(): TicketAutomationAction {
    return { type: "tag", tags: [] };
}

export default function AutomationRulesSettingsTab() {
    const { t } = useT();
    const text = t.ticketSettings.automation;
    const common = t.ticketSettings.common;
    const { data, isLoading, isError, refetch } = useTicketAutomationRules();
    const rules = data?.data?.data || [];
    const { data: agentsData } = useAssignableAgents();
    const agentOptions = ((agentsData?.data || agentsData || []) as any[]).map((a) => ({
        value: a.id,
        label: a.fullname,
    }));

    const createMutation = useCreateTicketAutomationRule();
    const updateMutation = useUpdateTicketAutomationRule();
    const deleteMutation = useDeleteTicketAutomationRule();

    // Auto-close solved tickets setting (companies.auto_close_solved_days).
    const { data: autoCloseData } = useAutoCloseSetting();
    const updateAutoCloseMutation = useUpdateAutoCloseSetting();
    const [autoCloseDays, setAutoCloseDays] = useState("");

    useEffect(() => {
        const value = autoCloseData?.data?.auto_close_solved_days;
        setAutoCloseDays(value === null || value === undefined ? "" : String(value));
    }, [autoCloseData]);

    const handleSaveAutoClose = async () => {
        const trimmed = autoCloseDays.trim();
        let value: number | null;
        if (trimmed === "") {
            value = null; // empty = disabled
        } else {
            const parsed = Number(trimmed);
            if (!Number.isInteger(parsed) || parsed < 0 || parsed > 365) {
                notify.warning(common.validationTitle, {
                    description:
                        text.autoClose.invalid,
                });
                return;
            }
            value = parsed;
        }
        try {
            await updateAutoCloseMutation.mutateAsync(value);
            notify.success(text.autoClose.saved);
        } catch (error: any) {
            notify.error(common.errorTitle, { description: error.message });
        }
    };

    const [editingId, setEditingId] = useState<string | null>(null);
    const [name, setName] = useState("");
    const [triggerType, setTriggerType] = useState<TicketAutomationTriggerType>("on_create");
    const [priority, setPriority] = useState("100");
    const [conditions, setConditions] = useState<TicketConditionClause[]>([emptyCondition()]);
    const [actions, setActions] = useState<TicketAutomationAction[]>([emptyAction()]);
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

    const resetForm = () => {
        setEditingId(null);
        setName("");
        setTriggerType("on_create");
        setPriority("100");
        setConditions([emptyCondition()]);
        setActions([emptyAction()]);
    };

    const handleEdit = (rule: TicketAutomationRule) => {
        setEditingId(rule.id);
        setName(rule.name);
        setTriggerType(rule.trigger_type);
        setPriority(String(rule.priority));
        setConditions((rule.conditions?.all || []).map((c) => ({ ...c })));
        setActions((rule.actions || []).map((a) => ({ ...a })));
    };

    const updateCondition = (index: number, patch: Partial<TicketConditionClause>) => {
        setConditions((prev) => prev.map((c, i) => (i === index ? { ...c, ...patch } : c)));
    };

    const updateAction = (index: number, patch: Partial<TicketAutomationAction>) => {
        setActions((prev) => prev.map((a, i) => (i === index ? { ...a, ...patch } : a)));
    };

    const handleSave = async () => {
        if (!name.trim()) {
            notify.warning(common.validationTitle, { description: text.nameRequired });
            return;
        }
        try {
            if (editingId) {
                await updateMutation.mutateAsync({
                    id: editingId,
                    data: {
                        name: name.trim(),
                        trigger_type: triggerType,
                        priority: Number(priority) || 100,
                        conditions: { all: conditions },
                        actions,
                    },
                });
                notify.success(text.updated);
            } else {
                await createMutation.mutateAsync({
                    name: name.trim(),
                    trigger_type: triggerType,
                    priority: Number(priority) || 100,
                    is_enabled: true,
                    conditions: { all: conditions },
                    actions,
                });
                notify.success(text.added);
            }
            resetForm();
        } catch (error: any) {
            notify.error(common.errorTitle, { description: error.message });
        }
    };

    const handleToggleEnabled = async (id: string, is_enabled: boolean) => {
        try {
            await updateMutation.mutateAsync({ id, data: { is_enabled } });
        } catch (error: any) {
            notify.error(common.errorTitle, { description: error.message });
        }
    };

    const columns = useMemo<MRT_ColumnDef<TicketAutomationRule>[]>(
        () => [
            {
                accessorKey: "name",
                header: common.name,
            },
            {
                id: "trigger",
                accessorFn: (row) => text.triggerNames[row.trigger_type],
                header: text.trigger,
            },
            {
                accessorKey: "priority",
                header: common.priority,
            },
            {
                id: "enabled",
                accessorFn: (row) => (row.is_enabled ? common.yes : common.no),
                header: text.enabled,
                Cell: ({ row }) => (
                    <Switch
                        checked={row.original.is_enabled}
                        onChange={(e) => handleToggleEnabled(row.original.id, e.target.checked)}
                        size="small"
                    />
                ),
            },
        ],
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [text, common]
    );

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6">
            <p className="text-sm text-gray-500 max-w-2xl">{text.description}</p>

            <div className="rounded-xl border border-gray-200 p-4 space-y-3">
                <div>
                    <h3 className="text-sm font-semibold text-gray-800">{text.autoClose.title}</h3>
                    <p className="text-xs text-gray-500 mt-1 max-w-2xl">
                        {text.autoClose.description}
                    </p>
                </div>
                <div className="flex flex-wrap items-end gap-3">
                    <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500">
                            {text.autoClose.days}
                        </label>
                        <AppInput
                            isBgWhite
                            type="number"
                            placeholder={text.autoClose.placeholder}
                            value={autoCloseDays}
                            inputProps={{ min: 0, max: 365 }}
                            onChange={(e) => setAutoCloseDays(e.target.value)}
                        />
                    </div>
                    <AppButton
                        onClick={handleSaveAutoClose}
                        disabled={updateAutoCloseMutation.isPending}
                    >
                        {common.save}
                    </AppButton>
                </div>
            </div>

            <div className="rounded-xl border border-gray-200 p-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500">{text.ruleName}</label>
                        <AppInput
                            isBgWhite
                            fullWidth
                            placeholder={text.namePlaceholder}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500">{text.trigger}</label>
                        <AppSelect
                            isBgWhite
                            fullWidth
                            value={triggerType}
                            options={TRIGGERS.map((value) => ({ value, label: text.triggers[value] }))}
                            onChange={(e) => setTriggerType(e.target.value as TicketAutomationTriggerType)}
                        />
                        {triggerType === "time_based" && (
                            <p className="text-xs text-gray-500">
                                {text.timeBasedHint}
                            </p>
                        )}
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500">{text.priorityLabel}</label>
                        <AppInput
                            isBgWhite
                            fullWidth
                            type="number"
                            value={priority}
                            onChange={(e) => setPriority(e.target.value)}
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-500">{text.conditions}</label>
                    {conditions.map((condition, index) => (
                        <div key={index} className="flex flex-wrap items-center gap-2">
                            <AppSelect
                                isBgWhite
                                value={condition.field}
                                options={CONDITION_FIELDS.map((value) => ({ value, label: t.tickets.form[value] }))}
                                onChange={(e) =>
                                    updateCondition(index, {
                                        field: e.target.value as string,
                                        value: valueOptionsForField(e.target.value as string)[0] || "",
                                    })
                                }
                            />
                            <AppSelect
                                isBgWhite
                                value={condition.op}
                                options={CONDITION_OPS.map((value) => ({ value, label: text.ops[value] }))}
                                onChange={(e) => updateCondition(index, { op: e.target.value as TicketConditionOp })}
                            />
                            <AppSelect
                                isBgWhite
                                value={condition.value}
                                options={valueOptionsForField(condition.field).map((v) => ({ value: v, label: v }))}
                                onChange={(e) => updateCondition(index, { value: e.target.value as string })}
                            />
                            <button
                                onClick={() => setConditions((prev) => prev.filter((_, i) => i !== index))}
                                className="text-gray-400 hover:text-red-600"
                                aria-label={text.removeCondition}
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                    <button
                        onClick={() => setConditions((prev) => [...prev, emptyCondition()])}
                        className="text-xs font-medium text-[#5479EE] hover:underline"
                    >
                        {text.addCondition}
                    </button>
                </div>

                <div className="space-y-2">
                    <label className="text-xs font-medium text-gray-500">{text.actions}</label>
                    {actions.map((action, index) => (
                        <div key={index} className="flex flex-wrap items-center gap-2">
                            <AppSelect
                                isBgWhite
                                value={action.type}
                                options={ACTION_TYPES.map((value) => ({ value, label: text.actionTypes[value] }))}
                                onChange={(e) => updateAction(index, { type: e.target.value as TicketAutomationAction["type"] })}
                            />
                            {action.type === "assign" && (
                                <AppSelect
                                    isBgWhite
                                    placeholder={text.selectAgent}
                                    value={action.assigned_agent_id || ""}
                                    options={agentOptions}
                                    onChange={(e) => updateAction(index, { assigned_agent_id: e.target.value as string })}
                                />
                            )}
                            {action.type === "tag" && (
                                <AppInput
                                    isBgWhite
                                    placeholder={text.tagsPlaceholder}
                                    value={(action.tags || []).join(", ")}
                                    onChange={(e) =>
                                        updateAction(index, {
                                            tags: e.target.value.split(",").map((tag) => tag.trim()).filter(Boolean),
                                        })
                                    }
                                />
                            )}
                            {action.type === "notify" && (
                                <>
                                    <AppInput
                                        isBgWhite
                                        placeholder={text.notificationTitle}
                                        value={action.title || ""}
                                        onChange={(e) => updateAction(index, { title: e.target.value })}
                                    />
                                    <AppInput
                                        isBgWhite
                                        placeholder={text.notificationDescription}
                                        value={action.description || ""}
                                        onChange={(e) => updateAction(index, { description: e.target.value })}
                                    />
                                </>
                            )}
                            {action.type === "change_status" && (
                                <AppSelect
                                    isBgWhite
                                    value={action.status || ""}
                                    options={STATUS_VALUES.map((v) => ({ value: v, label: v }))}
                                    onChange={(e) => updateAction(index, { status: e.target.value as string })}
                                />
                            )}
                            <button
                                onClick={() => setActions((prev) => prev.filter((_, i) => i !== index))}
                                className="text-gray-400 hover:text-red-600"
                                aria-label={text.removeAction}
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                    <button
                        onClick={() => setActions((prev) => [...prev, emptyAction()])}
                        className="text-xs font-medium text-[#5479EE] hover:underline"
                    >
                        {text.addAction}
                    </button>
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
            </div>

            <SuperTable<TicketAutomationRule>
                entityLabel={text.entity}
                searchPlaceholder={text.searchPlaceholder}
                tableId="ticket-automation-rules-table"
                urlKey="rules"
                columns={columns}
                data={rules}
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
                        icon={Zap}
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
                onConfirm={async () => {
                    if (!deleteTarget) return;
                    try {
                        await deleteMutation.mutateAsync(deleteTarget.id);
                        notify.success(text.removed);
                        setDeleteTarget(null);
                    } catch (error: any) {
                        notify.error(common.errorTitle, { description: error.message });
                    }
                }}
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
