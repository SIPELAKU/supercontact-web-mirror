"use client";

// components/admin/catalog-settings/CustomerTypesTab.tsx
//
// Customer types (Phase 3, spec I2): the `UnitsTab.tsx` manager, on the lazy
// SuperTable. A customer type is a RESOLUTION LEVEL - a price list assigned to
// "Reseller" prices every contact carrying that type, with no per-contact
// assignment - so archiving one is never a delete (spec A26) and exactly one
// type per tenant may be the default (partial unique index).

import { useCallback, useMemo, useState } from "react";
import { Chip } from "@mui/material";
import { Archive, Pencil, Plus, RotateCcw, Save, Star, Tags, X } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { EmptyState } from "@/components/ui/empty-state";
import { Switch } from "@/components/ui/switch";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import { SuperTable, type MRT_ColumnDef, type SuperTableState } from "@/components/ui/super-table";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText, valueLabel } from "@/lib/utils/language";
import { extractFieldErrors } from "@/lib/api/catalog-http";
import {
    useArchiveCustomerType,
    useCreateCustomerType,
    useCustomerTypes,
    useUpdateCustomerType,
} from "@/lib/hooks/useCommercialContext";
import {
    COMMERCIAL_CODE_PATTERN,
    COMMERCIAL_NAME_MAX_LENGTH,
    CUSTOMER_TYPE_CODE_MAX_LENGTH,
} from "@/lib/constants/commercial-context";
import type {
    CustomerType,
    CustomerTypeListParams,
    CustomerTypeSortBy,
    CustomerTypeUpdate,
} from "@/lib/types/CommercialContext";

interface Draft {
    code: string;
    name: string;
    sortOrder: string;
    isDefault: boolean;
}

const EMPTY_DRAFT: Draft = { code: "", name: "", sortOrder: "0", isDefault: false };

// `limit` MUST equal the table's batch size (25) or the lazy footer asks for
// page 2 of 25 while showing 10 and rows 11-25 vanish without a trace
// (the SuperTable README's non-negotiable rule).
const INITIAL_PARAMS: CustomerTypeListParams = {
    page: 1,
    limit: 25,
    search: "",
    include_inactive: false,
    sort_by: "sort_order",
    sort_order: "asc",
    include_total: true,
};

function sameParams(a: CustomerTypeListParams, b: CustomerTypeListParams): boolean {
    return (
        a.page === b.page &&
        a.limit === b.limit &&
        a.search === b.search &&
        a.include_inactive === b.include_inactive &&
        a.sort_by === b.sort_by &&
        a.sort_order === b.sort_order
    );
}

export default function CustomerTypesTab() {
    const { t } = useT();
    const text = t.catalogSettings.customerTypes;
    const common = t.catalogSettings.common;
    const [params, setParams] = useState<CustomerTypeListParams>(INITIAL_PARAMS);
    const { data, isLoading, isFetching, isError, refetch } = useCustomerTypes(params);
    const rows: CustomerType[] = data?.items ?? [];

    const createMutation = useCreateCustomerType();
    const updateMutation = useUpdateCustomerType();
    const archiveMutation = useArchiveCustomerType();
    const { confirm, confirmationPopup } = useConfirmationPopup();

    const [editing, setEditing] = useState<CustomerType | null>(null);
    const [adding, setAdding] = useState(false);
    const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    /** Local problems are kept as marks (keys of `catalogSettings.errors`); an
     *  API message shows as it came. */
    const errorText = (field: string) => valueLabel(t.catalogSettings.errors, fieldErrors[field]) || undefined;
    // Bumped after every mutation so the lazy list restarts from batch 1.
    const [mutationSeq, setMutationSeq] = useState(0);
    const bump = () => setMutationSeq((s) => s + 1);

    const resetForm = () => {
        setEditing(null);
        setAdding(false);
        setDraft(EMPTY_DRAFT);
        setFieldErrors({});
    };

    const beginEdit = (row: CustomerType) => {
        setAdding(false);
        setEditing(row);
        setDraft({
            code: row.code,
            name: row.name,
            sortOrder: String(row.sort_order ?? 0),
            isDefault: row.is_default,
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
        const code = draft.code.trim();
        const name = draft.name.trim();
        const sortOrder = draft.sortOrder.trim() === "" ? 0 : Number(draft.sortOrder);
        const problems: Record<string, string> = {};
        if (!editing) {
            if (!code) problems.code = "codeRequired";
            else if (!COMMERCIAL_CODE_PATTERN.test(code))
                problems.code = "codeFormat";
        }
        if (!name) problems.name = "nameRequired";
        else if (name.length > COMMERCIAL_NAME_MAX_LENGTH)
            problems.name = "nameTooLong";
        if (!Number.isInteger(sortOrder)) problems.sort_order = "wholeNumber";
        if (Object.keys(problems).length > 0) {
            setFieldErrors(problems);
            return;
        }
        try {
            if (editing) {
                const patch: CustomerTypeUpdate = {};
                if (name !== editing.name) patch.name = name;
                if (sortOrder !== editing.sort_order) patch.sort_order = sortOrder;
                if (draft.isDefault !== editing.is_default) patch.is_default = draft.isDefault;
                if (Object.keys(patch).length === 0) {
                    notify.info(common.noChanges);
                    resetForm();
                    return;
                }
                await updateMutation.mutateAsync({ id: editing.id, data: patch });
                notify.success(text.updated);
            } else {
                await createMutation.mutateAsync({
                    code,
                    name,
                    sort_order: sortOrder,
                    is_default: draft.isDefault,
                });
                notify.success(text.added, {
                    description: text.addedDescription,
                });
            }
            resetForm();
            bump();
        } catch (error: any) {
            handleServerError(error, common.saveFailed);
        }
    };

    const handleMakeDefault = async (row: CustomerType) => {
        try {
            // Exactly one default per tenant: the server demotes the incumbent
            // in the same transaction.
            await updateMutation.mutateAsync({ id: row.id, data: { is_default: true } });
            notify.success(text.defaultChanged, {
                description: formatText(text.defaultChangedDescription, { name: row.name }),
            });
            bump();
        } catch (error: any) {
            notify.error(common.defaultFailed, { description: error?.message });
        }
    };

    const handleArchive = (row: CustomerType) => {
        confirm({
            variant: "warning",
            title: text.archiveTitle,
            description: formatText(text.archiveDescription, { name: row.name }),
            confirmText: common.archive,
            cancelText: common.cancel,
            onConfirm: async () => {
                try {
                    await archiveMutation.mutateAsync(row.id);
                    notify.success(text.archivedToast);
                    bump();
                } catch (error: any) {
                    notify.error(common.archiveFailed, { description: error?.message });
                }
            },
        });
    };

    const handleRestore = async (row: CustomerType) => {
        try {
            await updateMutation.mutateAsync({ id: row.id, data: { status: "active" } });
            notify.success(text.restoredToast);
            bump();
        } catch (error: any) {
            notify.error(common.activateFailed, { description: error?.message });
        }
    };

    const handleStateChange = useCallback((state: SuperTableState) => {
        const page = state.pagination.pageIndex + 1;
        const sort = state.sorting?.[0];
        setParams((prev) => {
            const next: CustomerTypeListParams = {
                page,
                limit: state.pagination.pageSize,
                search: state.globalFilter || "",
                include_inactive: Boolean(state.filters?.include_inactive),
                sort_by: (sort?.id as CustomerTypeSortBy) ?? "sort_order",
                sort_order: sort ? (sort.desc ? "desc" : "asc") : "asc",
                include_total: page === 1,
            };
            return sameParams(prev, next) ? prev : next;
        });
    }, []);

    const columns = useMemo<MRT_ColumnDef<CustomerType>[]>(
        () => [
            { accessorKey: "name", header: common.name, size: 240 },
            {
                accessorKey: "code",
                header: common.code,
                size: 160,
                Cell: ({ cell }) => <span className="font-mono text-xs">{cell.getValue<string>()}</span>,
            },
            {
                id: "is_default",
                accessorFn: (row) => (row.is_default ? common.default : ""),
                header: common.default,
                size: 110,
                enableSorting: false,
                Cell: ({ row }) =>
                    row.original.is_default ? <Chip label={common.default} color="primary" size="small" /> : null,
            },
            { accessorKey: "sort_order", header: common.order, size: 100 },
            {
                id: "status",
                accessorFn: (row) => (row.status === "active" ? common.active : common.archived),
                header: common.status,
                size: 120,
                enableSorting: false,
                Cell: ({ row }) => (
                    <Chip
                        label={row.original.status === "active" ? common.active : common.archived}
                        color={row.original.status === "active" ? "success" : "default"}
                        size="small"
                    />
                ),
            },
        ],
        [common]
    );

    const saving = createMutation.isPending || updateMutation.isPending;
    // An ARCHIVED type cannot be the tenant default: the server refuses it, the
    // same rule the default price list carries.
    const defaultLocked = !!editing && editing.status !== "active";

    const editorRow = (
        <div className="flex flex-col gap-4 rounded-lg border bg-muted/40 p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                    <label className="mb-1 block text-xs font-medium">{common.code}</label>
                    <AppInput
                        isBgWhite
                        value={draft.code}
                        disabled={!!editing}
                        onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                        placeholder={text.codePlaceholder}
                        inputProps={{ maxLength: CUSTOMER_TYPE_CODE_MAX_LENGTH }}
                        error={!!fieldErrors.code}
                        helperText={errorText("code") ?? (editing ? common.codeLocked : undefined)}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-xs font-medium">{common.name}</label>
                    <AppInput
                        isBgWhite
                        value={draft.name}
                        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                        placeholder={text.namePlaceholder}
                        inputProps={{ maxLength: COMMERCIAL_NAME_MAX_LENGTH }}
                        error={!!fieldErrors.name}
                        helperText={errorText("name") ?? text.nameHint}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-xs font-medium">{common.order}</label>
                    <AppInput
                        isBgWhite
                        type="number"
                        value={draft.sortOrder}
                        onChange={(e) => setDraft({ ...draft, sortOrder: e.target.value })}
                        inputProps={{ step: 1 }}
                        error={!!fieldErrors.sort_order}
                        helperText={errorText("sort_order") ?? text.orderHint}
                    />
                </div>
                <div className="flex flex-col justify-center gap-2">
                    <label className="flex items-center gap-2 text-xs font-medium">
                        <Switch
                            checked={draft.isDefault}
                            disabled={defaultLocked}
                            onCheckedChange={(checked) => setDraft({ ...draft, isDefault: checked })}
                        />
                        {text.defaultSwitch}
                    </label>
                    {defaultLocked && (
                        <p className="text-[11px] text-gray-500">{text.defaultLocked}</p>
                    )}
                    {!!fieldErrors.is_default && (
                        <p className="text-[11px] text-red-600">{errorText("is_default")}</p>
                    )}
                </div>
            </div>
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
                <p className="font-medium">{text.infoTitle}</p>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-muted-foreground">
                    <li>{text.infoSet}</li>
                    <li>{text.infoOrder}</li>
                    <li>{text.infoDefault}</li>
                    <li>{text.infoArchive}</li>
                </ul>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
                {!adding && !editing && (
                    <AppButton
                        onClick={() => {
                            setAdding(true);
                            setDraft(EMPTY_DRAFT);
                            setFieldErrors({});
                        }}
                    >
                        <Plus className="mr-1.5 h-4 w-4" />
                        {text.add}
                    </AppButton>
                )}
            </div>

            {(adding || editing) && editorRow}

            <SuperTable<CustomerType>
                tableId="customer-types-table"
                urlKey=""
                entityLabel={text.entity}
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
                manualSorting
                onStateChange={handleStateChange}
                resetPageKey={mutationSeq}
                filters={[{ id: "include_inactive", label: common.showArchived, type: "boolean" }]}
                rowActions={[
                    {
                        id: "edit",
                        label: common.edit,
                        icon: <Pencil size={16} />,
                        onClick: (row) => beginEdit(row),
                    },
                    {
                        id: "make-default",
                        label: common.makeDefault,
                        icon: <Star size={16} />,
                        hidden: (row) => row.is_default || row.status !== "active",
                        onClick: (row) => handleMakeDefault(row),
                    },
                    {
                        id: "restore",
                        label: common.activateAgain,
                        icon: <RotateCcw size={16} />,
                        hidden: (row) => row.status === "active",
                        onClick: (row) => handleRestore(row),
                    },
                    {
                        id: "archive",
                        label: common.archive,
                        icon: <Archive size={16} />,
                        destructive: true,
                        hidden: (row) => row.status !== "active",
                        // Disabled WITH the reason: archiving the default would
                        // leave untyped contacts with no type at all.
                        disabled: (row) =>
                            row.is_default ? text.archiveBlocked : false,
                        onClick: (row) => handleArchive(row),
                    },
                ]}
                renderEmptyState={({ hasActiveFilters, hasSearch }) => (
                    <EmptyState
                        icon={Tags}
                        title={hasActiveFilters || hasSearch ? text.noMatch : text.empty}
                        description={text.emptyDescription}
                    />
                )}
                features={{
                    pagination: true,
                    globalFilter: true,
                    sorting: true,
                    columnFilters: false,
                    urlSync: true,
                    rowSelection: "none",
                }}
            />
        </div>
    );
}
