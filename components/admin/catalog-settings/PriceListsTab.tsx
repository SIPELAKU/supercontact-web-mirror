"use client";

import { useCallback, useMemo, useState } from "react";
import { Chip } from "@mui/material";
import { Archive, ListOrdered, Pencil, Plus, RotateCcw, Save, Star, X } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { EmptyState } from "@/components/ui/empty-state";
import { Switch } from "@/components/ui/switch";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import { SuperTable, type MRT_ColumnDef, type SuperTableState } from "@/components/ui/super-table";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { extractFieldErrors } from "@/lib/api/catalog-http";
import {
    useArchivePriceList,
    useCreatePriceList,
    usePriceLists,
    useUpdatePriceList,
} from "@/lib/hooks/usePriceLists";
import { PRICE_LIST_ROUNDINGS } from "@/lib/constants/price-list";
import { dateLocale, formatText, valueLabel } from "@/lib/utils/language";
import { formatValidityRange } from "@/lib/utils/priceGrid";
import {
    PRICE_LIST_CODE_MAX_LENGTH,
    PRICE_LIST_CODE_PATTERN,
    PRICE_LIST_NAME_MAX_LENGTH,
    type PriceList,
    type PriceListCreate,
    type PriceListListParams,
    type PriceListRounding,
    type PriceListSortBy,
    type PriceListStatus,
    type PriceListUpdate,
} from "@/lib/types/PriceList";

interface Draft {
    code: string;
    name: string;
    priority: string;
    rounding: PriceListRounding;
    markupPercent: string;
    isDefault: boolean;
    allowManualOverride: boolean;
    validFrom: string;
    validUntil: string;
}

const EMPTY_DRAFT: Draft = {
    code: "",
    name: "",
    priority: "0",
    rounding: "none",
    markupPercent: "",
    isDefault: false,
    allowManualOverride: false,
    validFrom: "",
    validUntil: "",
};

const INITIAL_PARAMS: PriceListListParams = {
    page: 1,
    limit: 25,
    search: "",
    sort_by: "priority",
    sort_order: "desc",
    include_total: true,
};

function sameParams(a: PriceListListParams, b: PriceListListParams): boolean {
    return (
        a.page === b.page &&
        a.limit === b.limit &&
        a.search === b.search &&
        a.status === b.status &&
        a.is_default === b.is_default &&
        a.sort_by === b.sort_by &&
        a.sort_order === b.sort_order
    );
}

/** `""` -> undefined, so an untouched optional field is simply not sent. */
function optionalDate(value: string): string | undefined {
    return value.trim() === "" ? undefined : value.trim();
}

export default function PriceListsTab() {
    const { t, language } = useT();
    const text = t.catalogSettings.priceLists;
    const common = t.catalogSettings.common;
    const windowText = t.productDetail.prices;
    const locale = dateLocale(language);
    const [params, setParams] = useState<PriceListListParams>(INITIAL_PARAMS);
    const { data, isLoading, isFetching, isError, refetch } = usePriceLists(params);
    const rows: PriceList[] = data?.price_lists ?? [];

    const createMutation = useCreatePriceList();
    const updateMutation = useUpdatePriceList();
    const archiveMutation = useArchivePriceList();
    const { confirm, confirmationPopup } = useConfirmationPopup();

    const [editing, setEditing] = useState<PriceList | null>(null);
    const [adding, setAdding] = useState(false);
    const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    /** Local problems are kept as marks (keys of the two `errors` groups); an
     *  API message shows as it came. */
    const errorText = (field: string) =>
        valueLabel({ ...t.catalogSettings.errors, ...text.errors }, fieldErrors[field]) || undefined;
    // Bumped after every mutation so the lazy list restarts from batch 1.
    const [mutationSeq, setMutationSeq] = useState(0);
    const bump = () => setMutationSeq((s) => s + 1);

    const resetForm = () => {
        setEditing(null);
        setAdding(false);
        setDraft(EMPTY_DRAFT);
        setFieldErrors({});
    };

    const beginEdit = (row: PriceList) => {
        setAdding(false);
        setEditing(row);
        setDraft({
            code: row.code,
            name: row.name,
            priority: String(row.priority ?? 0),
            rounding: row.rounding,
            markupPercent: row.markup_percent ?? "",
            isDefault: row.is_default,
            allowManualOverride: row.allow_manual_override,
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
        const code = draft.code.trim();
        const name = draft.name.trim();
        const problems: Record<string, string> = {};
        if (!editing) {
            if (!code) problems.code = "codeRequired";
            else if (!PRICE_LIST_CODE_PATTERN.test(code))
                problems.code = "codeFormat";
        }
        if (!name) problems.name = "nameRequired";
        else if (name.length > PRICE_LIST_NAME_MAX_LENGTH)
            problems.name = "nameTooLong";
        if (draft.markupPercent.trim() !== "" && Number(draft.markupPercent) < 0)
            problems.markup_percent = "markupNegative";
        if (draft.validFrom && draft.validUntil && draft.validUntil < draft.validFrom)
            problems.valid_until = "endBeforeStart";
        if (Object.keys(problems).length > 0) {
            setFieldErrors(problems);
            return;
        }

        const priority = Number(draft.priority) || 0;
        const markup = draft.markupPercent.trim() === "" ? null : Number(draft.markupPercent);

        try {
            if (editing) {
                const patch: PriceListUpdate = {};
                if (name !== editing.name) patch.name = name;
                if (priority !== editing.priority) patch.priority = priority;
                if (draft.rounding !== editing.rounding) patch.rounding = draft.rounding;
                if ((markup === null ? null : String(markup)) !== (editing.markup_percent === null ? null : String(Number(editing.markup_percent))))
                    patch.markup_percent = markup;
                if (draft.isDefault !== editing.is_default) patch.is_default = draft.isDefault;
                if (draft.allowManualOverride !== editing.allow_manual_override)
                    patch.allow_manual_override = draft.allowManualOverride;
                if ((draft.validFrom || null) !== (editing.valid_from ?? null))
                    patch.valid_from = draft.validFrom || null;
                if ((draft.validUntil || null) !== (editing.valid_until ?? null))
                    patch.valid_until = draft.validUntil || null;
                if (Object.keys(patch).length === 0) {
                    notify.info(common.noChanges);
                    resetForm();
                    return;
                }
                await updateMutation.mutateAsync({ id: editing.id, data: patch });
                notify.success(text.updated);
            } else {
                const payload: PriceListCreate = {
                    code,
                    name,
                    priority,
                    is_default: draft.isDefault,
                    allow_manual_override: draft.allowManualOverride,
                    markup_percent: markup,
                    rounding: draft.rounding,
                    valid_from: optionalDate(draft.validFrom),
                    valid_until: optionalDate(draft.validUntil),
                };
                await createMutation.mutateAsync(payload);
                notify.success(text.created, {
                    description: text.createdDescription,
                });
            }
            resetForm();
            bump();
        } catch (error: any) {
            handleServerError(error, common.saveFailed);
        }
    };

    const handleMakeDefault = async (row: PriceList) => {
        try {
            await updateMutation.mutateAsync({ id: row.id, data: { is_default: true } });
            notify.success(text.defaultChanged, {
                description: formatText(text.defaultChangedDescription, { name: row.name }),
            });
            bump();
        } catch (error: any) {
            notify.error(common.defaultFailed, { description: error?.message });
        }
    };

    const handleArchive = (row: PriceList) => {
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

    const handleRestore = async (row: PriceList) => {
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
            const next: PriceListListParams = {
                page,
                limit: state.pagination.pageSize,
                search: state.globalFilter || "",
                status: (state.filters?.status as PriceListStatus) || undefined,
                // A boolean filter is `true` or absent; sending `false` would
                // mean "only the non-default lists", which no chip claims.
                is_default: state.filters?.is_default ? true : undefined,
                sort_by: (sort?.id as PriceListSortBy) ?? "priority",
                sort_order: sort ? (sort.desc ? "desc" : "asc") : "desc",
                include_total: page === 1,
            };
            return sameParams(prev, next) ? prev : next;
        });
    }, []);

    const columns = useMemo<MRT_ColumnDef<PriceList>[]>(
        () => [
            { accessorKey: "name", header: common.name, size: 240 },
            {
                accessorKey: "code",
                header: common.code,
                size: 140,
                Cell: ({ cell }) => <span className="font-mono text-xs">{cell.getValue<string>()}</span>,
            },
            {
                id: "status",
                accessorFn: (row) => (row.status === "active" ? common.active : common.archived),
                header: common.status,
                size: 120,
                Cell: ({ row }) => (
                    <Chip
                        label={row.original.status === "active" ? common.active : common.archived}
                        color={row.original.status === "active" ? "success" : "default"}
                        size="small"
                    />
                ),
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
            { accessorKey: "priority", header: common.priority, size: 110 },
            {
                id: "allow_manual_override",
                accessorFn: (row) => (row.allow_manual_override ? text.columns.yes : text.columns.no),
                header: text.columns.manual,
                size: 130,
                enableSorting: false,
            },
            { accessorKey: "currency", header: common.currency, size: 110, enableSorting: false },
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
                id: "price_count",
                accessorFn: (row) => row.price_count ?? 0,
                header: text.columns.prices,
                size: 100,
                enableSorting: false,
            },
            {
                id: "assignment_count",
                accessorFn: (row) => row.assignment_count ?? 0,
                header: text.columns.customers,
                size: 110,
                enableSorting: false,
            },
        ],
        [text, common, windowText, locale]
    );

    const saving = createMutation.isPending || updateMutation.isPending;
    // An ARCHIVED list cannot become the company default: the server refuses
    // it (the mirror of "archive the default first"), because an archived
    // default is dropped from the resolution chain - every unassigned line
    // would fall to the catalogue price and no line could be overridden.
    // The row action "Make default" is already hidden for non-active rows;
    // this editor is the other way in.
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
                        inputProps={{ maxLength: PRICE_LIST_CODE_MAX_LENGTH }}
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
                        inputProps={{ maxLength: PRICE_LIST_NAME_MAX_LENGTH }}
                        error={!!fieldErrors.name}
                        helperText={errorText("name") ?? text.nameHint}
                    />
                </div>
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
                    <label className="mb-1 block text-xs font-medium">{text.rounding}</label>
                    <AppSelect
                        isBgWhite
                        fullWidth
                        value={draft.rounding}
                        options={PRICE_LIST_ROUNDINGS.map((value) => ({ value, label: text.roundings[value] }))}
                        onChange={(e) => setDraft({ ...draft, rounding: e.target.value as PriceListRounding })}
                        error={!!fieldErrors.rounding}
                        helperText={errorText("rounding")}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-xs font-medium">{text.markup}</label>
                    <AppInput
                        isBgWhite
                        type="number"
                        value={draft.markupPercent}
                        onChange={(e) => setDraft({ ...draft, markupPercent: e.target.value })}
                        placeholder={text.markupPlaceholder}
                        inputProps={{ min: 0, step: 0.01 }}
                        error={!!fieldErrors.markup_percent}
                        helperText={errorText("markup_percent") ?? text.markupHint}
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
                    <label className="flex items-center gap-2 text-xs font-medium">
                        <Switch
                            checked={draft.allowManualOverride}
                            onCheckedChange={(checked) => setDraft({ ...draft, allowManualOverride: checked })}
                        />
                        {text.manualSwitch}
                    </label>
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
                    <li>{text.infoPriority}</li>
                    <li>{text.infoNone}</li>
                    <li>{text.infoManual}</li>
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

            <SuperTable<PriceList>
                tableId="price-lists-table"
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
                // A real anchor on the name: one tab stop per row, middle-click
                // and open-in-new-tab for free (SuperTable's primaryColumn rule).
                primaryColumn={{
                    accessorKey: "name",
                    href: (row) => `/settings/sales/price-lists/${row.id}`,
                }}
                filters={[
                    {
                        id: "status",
                        label: common.status,
                        type: "select",
                        options: [
                            { value: "active", label: common.active },
                            { value: "archived", label: common.archived },
                        ],
                    },
                    { id: "is_default", label: common.default, type: "boolean" },
                ]}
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
                        // Disabled WITH the reason: an archived default would
                        // remove both the fall-through anchor and the manual
                        // override permission in one click.
                        disabled: (row) => (row.is_default ? text.archiveBlocked : false),
                        onClick: (row) => handleArchive(row),
                    },
                ]}
                renderEmptyState={({ hasActiveFilters, hasSearch }) => (
                    <EmptyState
                        icon={ListOrdered}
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
