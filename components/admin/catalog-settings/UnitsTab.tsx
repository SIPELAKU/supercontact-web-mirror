"use client";

import { useCallback, useMemo, useState } from "react";
import { Chip } from "@mui/material";
import { Archive, Pencil, Plus, RotateCcw, Ruler, Save, X } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { EmptyState } from "@/components/ui/empty-state";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import { SuperTable, type MRT_ColumnDef, type SuperTableState } from "@/components/ui/super-table";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, pluralText, valueLabel } from "@/lib/utils/language";
import { extractFieldErrors } from "@/lib/api/catalog-http";
import { useArchiveUnit, useCreateUnit, useUnits, useUpdateUnit } from "@/lib/hooks/useUnits";
import type { Unit, UnitListParams, UnitPrecision, UnitSortBy, UnitUpdate } from "@/lib/types/Unit";

/** Decimals a quantity may use; the names are in the dictionary. */
const PRECISIONS: UnitPrecision[] = [0, 1, 2];

const UNIT_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,15}$/;

interface Draft {
    code: string;
    name: string;
    precision: string;
}

const EMPTY_DRAFT: Draft = { code: "", name: "", precision: "0" };

const INITIAL_PARAMS: UnitListParams = {
    page: 1,
    limit: 25,
    search: "",
    include_inactive: false,
    sort_order: "asc",
    include_total: true,
};

function sameParams(a: UnitListParams, b: UnitListParams): boolean {
    return (
        a.page === b.page &&
        a.limit === b.limit &&
        a.search === b.search &&
        a.include_inactive === b.include_inactive &&
        a.sort_by === b.sort_by &&
        a.sort_order === b.sort_order
    );
}

export default function UnitsTab() {
    const { t, language } = useT();
    const text = t.catalogSettings.units;
    const common = t.catalogSettings.common;
    const [params, setParams] = useState<UnitListParams>(INITIAL_PARAMS);
    const { data, isLoading, isFetching, isError, refetch } = useUnits(params);
    const rows: Unit[] = data?.units ?? [];

    const createMutation = useCreateUnit();
    const updateMutation = useUpdateUnit();
    const archiveMutation = useArchiveUnit();
    const { confirm, confirmationPopup } = useConfirmationPopup();

    const [editing, setEditing] = useState<Unit | null>(null);
    const [adding, setAdding] = useState(false);
    const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    /** Local problems are kept as marks (keys of `text.errors`); an API
     *  message shows as it came. */
    const errorText = (field: string) => valueLabel(text.errors, fieldErrors[field]) || undefined;
    // Bumped after every mutation so the lazy list restarts from batch 1.
    const [mutationSeq, setMutationSeq] = useState(0);
    const bump = () => setMutationSeq((s) => s + 1);

    const resetForm = () => {
        setEditing(null);
        setAdding(false);
        setDraft(EMPTY_DRAFT);
        setFieldErrors({});
    };

    const beginEdit = (unit: Unit) => {
        setAdding(false);
        setEditing(unit);
        setDraft({ code: unit.code, name: unit.name, precision: String(unit.precision) });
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
        const precision = Number(draft.precision) as UnitPrecision;
        const problems: Record<string, string> = {};
        if (!editing) {
            if (!code) problems.code = "codeRequired";
            else if (!UNIT_CODE_PATTERN.test(code)) problems.code = "codeFormat";
        }
        if (!name) problems.name = "nameRequired";
        else if (name.length > 32) problems.name = "nameTooLong";
        if (Object.keys(problems).length > 0) {
            setFieldErrors(problems);
            return;
        }
        try {
            if (editing) {
                const patch: UnitUpdate = {};
                if (name !== editing.name) patch.name = name;
                if (precision !== editing.precision) patch.precision = precision;
                if (Object.keys(patch).length === 0) {
                    notify.info(common.noChanges);
                    resetForm();
                    return;
                }
                await updateMutation.mutateAsync({ id: editing.id, data: patch });
                notify.success(text.updated, {
                    description:
                        patch.precision !== undefined && patch.precision < editing.precision
                            ? text.lowerPrecision
                            : undefined,
                });
            } else {
                await createMutation.mutateAsync({ code, name, precision });
                notify.success(text.added);
            }
            resetForm();
            bump();
        } catch (error: any) {
            handleServerError(error, common.saveFailed);
        }
    };

    const handleArchive = (unit: Unit) => {
        confirm({
            variant: "warning",
            title: text.archiveTitle,
            description: pluralText(text.archiveDescription, unit.product_count ?? 0, dateLocale(language)),
            confirmText: common.archive,
            cancelText: common.cancel,
            onConfirm: async () => {
                try {
                    await archiveMutation.mutateAsync(unit.id);
                    notify.success(text.archivedToast);
                    bump();
                } catch (error: any) {
                    notify.error(common.archiveFailed, { description: error?.message });
                }
            },
        });
    };

    const handleRestore = async (unit: Unit) => {
        try {
            await updateMutation.mutateAsync({ id: unit.id, data: { is_active: true } });
            notify.success(text.restoredToast);
            bump();
        } catch (error: any) {
            notify.error(common.restoreFailed, { description: error?.message });
        }
    };

    const handleStateChange = useCallback((state: SuperTableState) => {
        const page = state.pagination.pageIndex + 1;
        const sort = state.sorting?.[0];
        setParams((prev) => {
            const next: UnitListParams = {
                page,
                limit: state.pagination.pageSize,
                search: state.globalFilter || "",
                include_inactive: Boolean(state.filters?.include_inactive),
                sort_by: sort?.id as UnitSortBy | undefined,
                sort_order: sort ? (sort.desc ? "desc" : "asc") : "asc",
                include_total: page === 1,
            };
            return sameParams(prev, next) ? prev : next;
        });
    }, []);

    const columns = useMemo<MRT_ColumnDef<Unit>[]>(
        () => [
            {
                accessorKey: "code",
                header: common.code,
                size: 140,
                Cell: ({ cell }) => <span className="font-mono text-xs">{cell.getValue<string>()}</span>,
            },
            { accessorKey: "name", header: common.name, size: 220 },
            {
                accessorKey: "precision",
                header: text.columns.precision,
                size: 150,
                Cell: ({ cell }) => valueLabel(text.precisions, String(cell.getValue<number>())),
            },
            {
                id: "product_count",
                accessorFn: (row) => row.product_count ?? 0,
                header: text.columns.products,
                size: 100,
                enableSorting: false,
            },
            {
                id: "is_active",
                accessorFn: (row) => (row.is_active ? common.active : common.archived),
                header: common.status,
                size: 110,
                Cell: ({ row }) => (
                    <Chip
                        label={row.original.is_active ? common.active : common.archived}
                        color={row.original.is_active ? "success" : "default"}
                        size="small"
                    />
                ),
            },
        ],
        [text, common]
    );

    const editorRow = (
        <div className="flex flex-col gap-3 rounded-lg border bg-muted/40 p-4 sm:flex-row sm:items-start">
            <div className="sm:w-40">
                <label className="mb-1 block text-xs font-medium">{common.code}</label>
                <AppInput
                    isBgWhite
                    value={draft.code}
                    disabled={!!editing}
                    onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                    placeholder={text.codePlaceholder}
                    inputProps={{ maxLength: 16 }}
                    error={!!fieldErrors.code}
                    helperText={errorText("code")}
                />
            </div>
            <div className="flex-1">
                <label className="mb-1 block text-xs font-medium">{common.name}</label>
                <AppInput
                    isBgWhite
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                    placeholder={text.namePlaceholder}
                    inputProps={{ maxLength: 32 }}
                    error={!!fieldErrors.name}
                    helperText={errorText("name") ?? text.nameHint}
                />
            </div>
            <div className="sm:w-64">
                <label className="mb-1 block text-xs font-medium">{text.precisionLabel}</label>
                <AppSelect
                    isBgWhite
                    fullWidth
                    value={draft.precision}
                    options={PRECISIONS.map((value) => ({ value: String(value), label: text.precisionOptions[value] }))}
                    onChange={(e) => setDraft({ ...draft, precision: String(e.target.value) })}
                    error={!!fieldErrors.precision}
                    helperText={errorText("precision")}
                />
            </div>
            <div className="flex gap-2 sm:pt-5">
                <AppButton onClick={handleSave} disabled={createMutation.isPending || updateMutation.isPending}>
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
                    <li>{text.infoWhole}</li>
                    <li>{text.infoLower}</li>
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

            <SuperTable<Unit>
                tableId="units-table"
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
                        id: "archive",
                        label: common.archive,
                        icon: <Archive size={16} />,
                        destructive: true,
                        hidden: (row) => !row.is_active,
                        onClick: (row) => handleArchive(row),
                    },
                    {
                        id: "restore",
                        label: common.restore,
                        icon: <RotateCcw size={16} />,
                        hidden: (row) => row.is_active,
                        onClick: (row) => handleRestore(row),
                    },
                ]}
                renderEmptyState={({ hasActiveFilters, hasSearch }) => (
                    <EmptyState
                        icon={Ruler}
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
