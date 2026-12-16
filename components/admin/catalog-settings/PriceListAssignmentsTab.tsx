"use client";

import { useCallback, useMemo, useState } from "react";
import { Chip } from "@mui/material";
import { Pencil, Plus, Save, Trash2, Users, X } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { EmptyState } from "@/components/ui/empty-state";
import { Switch } from "@/components/ui/switch";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import { SuperTable, type MRT_ColumnDef, type SuperTableState } from "@/components/ui/super-table";
import CustomerTargetPicker from "@/components/admin/catalog-settings/CustomerTargetPicker";
import { ASSIGNMENT_TARGET_TYPES } from "@/lib/constants/price-list";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { extractFieldErrors } from "@/lib/api/catalog-http";
import {
    useCreateAssignment,
    useDeleteAssignment,
    usePriceListAssignments,
    useUpdateAssignment,
} from "@/lib/hooks/usePriceLists";
import { dateLocale, formatText, valueLabel } from "@/lib/utils/language";
import { formatValidityRange } from "@/lib/utils/priceGrid";
import {
    CONTRACT_REF_MAX_LENGTH,
    type AssignmentTargetSearchItem,
    type AssignmentTargetType,
    type PriceList,
    type PriceListAssignment,
    type PriceListAssignmentListParams,
    type PriceListAssignmentUpdate,
} from "@/lib/types/PriceList";

interface Draft {
    targetType: AssignmentTargetType;
    target: AssignmentTargetSearchItem | null;
    priority: string;
    isContract: boolean;
    contractRef: string;
    validFrom: string;
    validUntil: string;
}

const EMPTY_DRAFT: Draft = {
    targetType: "contact",
    target: null,
    priority: "0",
    isContract: false,
    contractRef: "",
    validFrom: "",
    validUntil: "",
};

const INITIAL_PARAMS: PriceListAssignmentListParams = {
    page: 1,
    limit: 25,
    search: "",
    include_total: true,
};

function sameParams(a: PriceListAssignmentListParams, b: PriceListAssignmentListParams): boolean {
    return (
        a.page === b.page &&
        a.limit === b.limit &&
        a.search === b.search &&
        a.target_type === b.target_type &&
        a.only_open === b.only_open
    );
}

export default function PriceListAssignmentsTab({ priceList }: { priceList: PriceList }) {
    const { t, language } = useT();
    const text = t.catalogSettings.priceLists.assignments;
    const common = t.catalogSettings.common;
    const windowText = t.productDetail.prices;
    const locale = dateLocale(language);
    const [params, setParams] = useState<PriceListAssignmentListParams>(INITIAL_PARAMS);
    const { data, isLoading, isFetching, isError, refetch } = usePriceListAssignments(
        priceList.id,
        params
    );
    const rows: PriceListAssignment[] = data?.assignments ?? [];

    const createMutation = useCreateAssignment();
    const updateMutation = useUpdateAssignment();
    const deleteMutation = useDeleteAssignment();
    const { confirm, confirmationPopup } = useConfirmationPopup();

    const [adding, setAdding] = useState(false);
    const [editing, setEditing] = useState<PriceListAssignment | null>(null);
    const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    /** Local problems are kept as marks (keys of the two `errors` groups); an
     *  API message shows as it came. */
    const errorText = (field: string) =>
        valueLabel({ ...t.catalogSettings.errors, ...text.errors }, fieldErrors[field]) || undefined;
    const [mutationSeq, setMutationSeq] = useState(0);

    const resetForm = () => {
        setAdding(false);
        setEditing(null);
        setDraft(EMPTY_DRAFT);
        setFieldErrors({});
    };

    const beginEdit = (row: PriceListAssignment) => {
        setAdding(false);
        setEditing(row);
        setDraft({
            targetType: row.target_type,
            target: row.target
                ? { id: row.target.id, target_type: row.target_type, label: row.target.label, secondary: null }
                : null,
            priority: String(row.priority ?? 0),
            isContract: row.is_contract,
            contractRef: row.contract_ref ?? "",
            validFrom: row.valid_from ?? "",
            validUntil: row.valid_until ?? "",
        });
        setFieldErrors({});
    };

    const handleServerError = (error: any, title: string) => {
        const fe = extractFieldErrors(error);
        const known = Object.keys(fe).filter((k) => k !== "_");
        if (known.length > 0) setFieldErrors(fe);
        if (known.length === 0 || fe._) notify.error(title, { description: fe._ ?? error?.message });
    };

    const handleSave = async () => {
        const problems: Record<string, string> = {};
        if (!editing && !draft.target) problems.target_id = "targetRequired";
        if (draft.contractRef.length > CONTRACT_REF_MAX_LENGTH)
            problems.contract_ref = "contractRefTooLong";
        if (draft.validFrom && draft.validUntil && draft.validUntil < draft.validFrom)
            problems.valid_until = "endBeforeStart";
        if (Object.keys(problems).length > 0) {
            setFieldErrors(problems);
            return;
        }

        const priority = Number(draft.priority) || 0;
        try {
            if (editing) {
                // The target itself is immutable: remove and re-assign to point
                // the list at somebody else.
                const patch: PriceListAssignmentUpdate = {};
                if (priority !== editing.priority) patch.priority = priority;
                if (draft.isContract !== editing.is_contract) patch.is_contract = draft.isContract;
                if ((draft.contractRef || null) !== (editing.contract_ref ?? null))
                    patch.contract_ref = draft.contractRef || null;
                if ((draft.validFrom || null) !== (editing.valid_from ?? null))
                    patch.valid_from = draft.validFrom || null;
                if ((draft.validUntil || null) !== (editing.valid_until ?? null))
                    patch.valid_until = draft.validUntil || null;
                if (Object.keys(patch).length === 0) {
                    notify.info(common.noChanges);
                    resetForm();
                    return;
                }
                await updateMutation.mutateAsync({
                    priceListId: priceList.id,
                    assignmentId: editing.id,
                    data: patch,
                });
                notify.success(text.updated);
            } else {
                await createMutation.mutateAsync({
                    priceListId: priceList.id,
                    data: {
                        target_type: draft.targetType,
                        target_id: draft.target!.id,
                        priority,
                        is_contract: draft.isContract,
                        contract_ref: draft.contractRef || null,
                        valid_from: draft.validFrom || null,
                        valid_until: draft.validUntil || null,
                    },
                });
                notify.success(text.added, {
                    description: formatText(text.addedDescription, {
                        name: priceList.name,
                        customer: draft.target?.label ?? text.thisCustomer,
                    }),
                });
            }
            resetForm();
            setMutationSeq((s) => s + 1);
        } catch (error: any) {
            handleServerError(error, text.saveFailed);
        }
    };

    const handleDelete = (row: PriceListAssignment) => {
        confirm({
            variant: "warning",
            title: text.deleteTitle,
            description: formatText(text.deleteDescription, {
                customer: row.target?.label ?? text.thisCustomerFirst,
                name: priceList.name,
            }),
            confirmText: common.delete,
            cancelText: common.cancel,
            onConfirm: async () => {
                try {
                    await deleteMutation.mutateAsync({
                        priceListId: priceList.id,
                        assignmentId: row.id,
                    });
                    notify.success(text.deletedToast);
                    setMutationSeq((s) => s + 1);
                } catch (error: any) {
                    notify.error(common.deleteFailed, { description: error?.message });
                }
            },
        });
    };

    const handleStateChange = useCallback((state: SuperTableState) => {
        const page = state.pagination.pageIndex + 1;
        setParams((prev) => {
            const next: PriceListAssignmentListParams = {
                page,
                limit: state.pagination.pageSize,
                search: state.globalFilter || "",
                target_type: (state.filters?.target_type as AssignmentTargetType) || undefined,
                only_open: state.filters?.only_open ? true : undefined,
                include_total: page === 1,
            };
            return sameParams(prev, next) ? prev : next;
        });
    }, []);

    const columns = useMemo<MRT_ColumnDef<PriceListAssignment>[]>(
        () => [
            {
                id: "target",
                accessorFn: (row) => row.target?.label ?? row.target_id,
                header: text.target,
                size: 300,
                Cell: ({ row }) => (
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span>{row.original.target?.label ?? text.unknownTarget}</span>
                        <Chip label={text.targetTypes[row.original.target_type]} size="small" />
                        {/* Same field, same meaning, for all six kinds: the
                            code of a type or segment, the channel type, the
                            region level (spec 0.15). */}
                        {row.original.target?.secondary && (
                            <span className="text-[11px] text-gray-500">{row.original.target.secondary}</span>
                        )}
                        {!row.original.target_exists && (
                            <Chip label={text.targetGone} color="warning" size="small" />
                        )}
                    </div>
                ),
            },
            { accessorKey: "priority", header: common.priority, size: 110 },
            {
                id: "validity",
                accessorFn: (row) =>
                    row.valid_from || row.valid_until
                        ? formatValidityRange(
                              { valid_from: row.valid_from ?? "", valid_until: row.valid_until },
                              windowText,
                              locale
                          )
                        : common.alwaysValid,
                header: common.validity,
                size: 200,
                enableSorting: false,
            },
            {
                id: "is_contract",
                accessorFn: (row) => (row.is_contract ? text.contract : ""),
                header: text.contract,
                size: 120,
                enableSorting: false,
                Cell: ({ row }) =>
                    row.original.is_contract ? <Chip label={text.contract} color="info" size="small" /> : null,
            },
            {
                accessorKey: "contract_ref",
                header: text.contractRef,
                size: 180,
                enableSorting: false,
                Cell: ({ cell }) => cell.getValue<string | null>() ?? "-",
            },
        ],
        [text, common, windowText, locale]
    );

    const saving = createMutation.isPending || updateMutation.isPending;

    const editorRow = (
        <div className="flex flex-col gap-4 rounded-lg border bg-muted/40 p-4">
            <CustomerTargetPicker
                targetType={draft.targetType}
                onTargetTypeChange={(next) => setDraft((prev) => ({ ...prev, targetType: next }))}
                value={draft.target}
                onChange={(next) => setDraft((prev) => ({ ...prev, target: next }))}
                disabled={!!editing}
                error={!!fieldErrors.target_id}
                helperText={errorText("target_id") ?? (editing ? text.targetLocked : undefined)}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                    <label className="mb-1 block text-xs font-medium">{common.priority}</label>
                    <AppInput
                        isBgWhite
                        type="number"
                        value={draft.priority}
                        onChange={(e) => setDraft({ ...draft, priority: e.target.value })}
                        inputProps={{ step: 1 }}
                        error={!!fieldErrors.priority}
                        helperText={errorText("priority") ?? common.priorityHint}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-xs font-medium">{text.contractRef}</label>
                    <AppInput
                        isBgWhite
                        value={draft.contractRef}
                        onChange={(e) => setDraft({ ...draft, contractRef: e.target.value })}
                        inputProps={{ maxLength: CONTRACT_REF_MAX_LENGTH }}
                        error={!!fieldErrors.contract_ref}
                        helperText={errorText("contract_ref")}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-xs font-medium">{common.validFrom}</label>
                    <input
                        type="date"
                        aria-label={common.validFrom}
                        value={draft.validFrom}
                        onChange={(e) => setDraft({ ...draft, validFrom: e.target.value })}
                        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-[#5479EE] focus:outline-none"
                    />
                </div>
                <div>
                    <label className="mb-1 block text-xs font-medium">{common.validUntil}</label>
                    <input
                        type="date"
                        aria-label={common.validUntil}
                        value={draft.validUntil}
                        onChange={(e) => setDraft({ ...draft, validUntil: e.target.value })}
                        className={`w-full rounded-lg border bg-white px-3 py-2 text-sm focus:border-[#5479EE] focus:outline-none ${
                            fieldErrors.valid_until ? "border-red-500" : "border-gray-200"
                        }`}
                    />
                    {fieldErrors.valid_until && (
                        <p className="mt-1 text-xs text-red-600">{errorText("valid_until")}</p>
                    )}
                </div>
            </div>
            <label className="flex items-center gap-2 text-xs font-medium">
                <Switch
                    checked={draft.isContract}
                    onCheckedChange={(checked) => setDraft({ ...draft, isContract: checked })}
                />
                {text.contractSwitch}
            </label>
            <div className="flex gap-2">
                <AppButton onClick={handleSave} disabled={saving}>
                    <Save className="mr-1.5 h-4 w-4" />
                    {common.save}
                </AppButton>
                <AppButton variantStyle="outline" onClick={resetForm} aria-label={common.cancel}>
                    <X className="h-4 w-4" />
                </AppButton>
            </div>
        </div>
    );

    return (
        <div className="flex flex-col gap-4">
            {confirmationPopup}

            <div className="rounded-lg border-l-4 border-l-sky-500 bg-sky-50 p-4 text-sm dark:bg-sky-950/30">
                <p>{text.info}</p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
                {!adding && !editing && (
                    <AppButton onClick={() => setAdding(true)}>
                        <Plus className="mr-1.5 h-4 w-4" />
                        {text.add}
                    </AppButton>
                )}
            </div>

            {(adding || editing) && editorRow}

            <SuperTable<PriceListAssignment>
                tableId="price-list-assignments-table"
                urlKey="assignments"
                entityLabel={text.entity}
                // The server matches the TARGET (contact `search_text`, CRM
                // company name/industry/domain) as well as `contract_ref`, so
                // the box says both of the things it actually searches.
                searchPlaceholder={text.searchPlaceholder}
                columns={columns}
                data={rows}
                getRowId={(row) => row.id}
                isLoading={isLoading}
                isFetching={isFetching}
                isError={isError}
                errorMessage={text.loadFailed}
                onRetry={() => refetch()}
                rowCount={typeof data?.total === "number" ? data.total : undefined}
                manualPagination
                manualFiltering
                onStateChange={handleStateChange}
                resetPageKey={mutationSeq}
                filters={[
                    {
                        // Six options since Phase 3, derived from
                        // ASSIGNMENT_TARGET_TYPES - the filter picks the new
                        // kinds up with no edit here.
                        id: "target_type",
                        label: text.targetType,
                        type: "select",
                        options: ASSIGNMENT_TARGET_TYPES.map((value) => ({ value, label: text.targetTypes[value] })),
                    },
                    { id: "only_open", label: text.onlyValid, type: "boolean" },
                ]}
                rowActions={[
                    {
                        id: "edit",
                        label: common.edit,
                        icon: <Pencil size={16} />,
                        onClick: (row) => beginEdit(row),
                    },
                    {
                        id: "delete",
                        label: common.delete,
                        icon: <Trash2 size={16} />,
                        destructive: true,
                        onClick: (row) => handleDelete(row),
                    },
                ]}
                renderEmptyState={({ hasActiveFilters, hasSearch }) => (
                    <EmptyState
                        icon={Users}
                        title={hasActiveFilters || hasSearch ? text.noMatch : text.empty}
                        description={text.emptyDescription}
                    />
                )}
                features={{
                    pagination: true,
                    globalFilter: true,
                    sorting: false,
                    columnFilters: false,
                    urlSync: true,
                    rowSelection: "none",
                }}
            />
        </div>
    );
}
