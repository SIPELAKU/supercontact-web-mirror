"use client";

// components/admin/catalog-settings/RegionsTab.tsx
//
// Regions (Phase 3, spec I2): the `ProductCategoriesTab.tsx` manager - a paged
// flat list plus a separate full-tree query feeding the parent picker and the
// parent filter - with the two importers on the toolbar.
//
// Two rules the screen must state rather than merely obey:
//   * the CRM importer NEVER invents a region. It matches text on the saved
//     companies against regions THIS TENANT has, so the dry-run report's
//     unmatched list (with its row counts) is the instruction for what to add
//     next (spec A19, E6.3).
//   * only the province tier ships as reference data - 1 country + 38
//     provinces with ISO 3166-2:ID codes. Kabupaten and kecamatan matching
//     works, against regions the tenant creates (spec K4, owner review L(c)).

import { useCallback, useMemo, useState } from "react";
import { Chip } from "@mui/material";
import { Archive, Download, Map, Pencil, Plus, RotateCcw, Save, Wand2, X } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppDialog } from "@/components/ui/app-dialog";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import { SuperTable, type MRT_ColumnDef, type SuperTableState } from "@/components/ui/super-table";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText, pluralText, valueLabel } from "@/lib/utils/language";
import { richText } from "@/lib/utils/richText";
import { extractFieldErrors } from "@/lib/api/catalog-http";
import {
    useArchiveRegion,
    useCreateRegion,
    useImportReferenceRegions,
    useImportRegionsFromCrm,
    useRegionTree,
    useRegions,
    useUpdateRegion,
} from "@/lib/hooks/useCommercialContext";
import { descendantIds, findNode, flattenTree, subtreeHeight } from "@/lib/utils/categoryTree";
import {
    COMMERCIAL_CODE_PATTERN,
    CRM_IMPORT_LEVELS,
    MAX_REGION_DEPTH_INDEX,
    REGION_CODE_MAX_LENGTH,
    REGION_LEVELS,
    REGION_NAME_MAX_LENGTH,
} from "@/lib/constants/commercial-context";
import type {
    Region,
    RegionCrmImportResponse,
    RegionLevel,
    RegionListParams,
    RegionSortBy,
    RegionUpdate,
} from "@/lib/types/CommercialContext";

interface Draft {
    code: string;
    name: string;
    level: RegionLevel;
    parentId: string;
}

const EMPTY_DRAFT: Draft = { code: "", name: "", level: "province", parentId: "" };

// `limit` MUST equal the table's batch size (25) - the SuperTable README rule.
const INITIAL_PARAMS: RegionListParams = {
    page: 1,
    limit: 25,
    search: "",
    include_inactive: false,
    sort_by: "name",
    sort_order: "asc",
    include_total: true,
};

function sameParams(a: RegionListParams, b: RegionListParams): boolean {
    return (
        a.page === b.page &&
        a.limit === b.limit &&
        a.search === b.search &&
        a.include_inactive === b.include_inactive &&
        a.level === b.level &&
        a.parent_id === b.parent_id &&
        a.sort_by === b.sort_by &&
        a.sort_order === b.sort_order
    );
}

export default function RegionsTab() {
    const { t, language } = useT();
    const text = t.catalogSettings.regions;
    const common = t.catalogSettings.common;
    const [params, setParams] = useState<RegionListParams>(INITIAL_PARAMS);
    const { data, isLoading, isFetching, isError, refetch } = useRegions(params);
    const { data: tree } = useRegionTree();
    const rows: Region[] = data?.items ?? [];
    const flat = useMemo(() => flattenTree(tree ?? []), [tree]);
    const locale = dateLocale(language);
    const levelOptions = REGION_LEVELS.map((value) => ({ value, label: text.levels[value] }));

    const createMutation = useCreateRegion();
    const updateMutation = useUpdateRegion();
    const archiveMutation = useArchiveRegion();
    const referenceImport = useImportReferenceRegions();
    const crmImport = useImportRegionsFromCrm();
    const { confirm, confirmationPopup } = useConfirmationPopup();

    const [editing, setEditing] = useState<Region | null>(null);
    const [adding, setAdding] = useState(false);
    const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    /** Local problems are kept as marks (keys of `errors`); an API message
     *  shows as it came. A region's name may be longer than the others'. */
    const errorText = (field: string) =>
        valueLabel({ ...t.catalogSettings.errors, nameTooLong: text.nameTooLong }, fieldErrors[field]) || undefined;
    // Bumped after every mutation so the lazy list restarts from batch 1.
    const [mutationSeq, setMutationSeq] = useState(0);
    const bump = () => setMutationSeq((s) => s + 1);

    // The dry-run report a user confirms against; null while the dialog is shut.
    const [crmReport, setCrmReport] = useState<RegionCrmImportResponse | null>(null);

    const resetForm = () => {
        setEditing(null);
        setAdding(false);
        setDraft(EMPTY_DRAFT);
        setFieldErrors({});
    };

    const beginEdit = (row: Region) => {
        setAdding(false);
        setEditing(row);
        setDraft({
            code: row.code,
            name: row.name,
            level: row.level,
            parentId: row.parent_id ?? "",
        });
        setFieldErrors({});
    };

    // Parent picker: the active tree minus the node itself and its subtree (a
    // cycle), with every node that cannot take THIS node's subtree without
    // breaking the five-level cap disabled and labelled with the reason.
    const parentOptions = useMemo(() => {
        const excluded = new Set(editing ? [editing.id, ...descendantIds(tree ?? [], editing.id)] : []);
        const height = editing ? subtreeHeight(tree ?? [], editing.id) : 0;
        const options: { value: string; label: string; disabled?: boolean }[] = [
            { value: "", label: text.noParent },
        ];
        for (const node of flat) {
            if (excluded.has(node.id)) continue;
            const tooDeep = node.depth + 1 + height > MAX_REGION_DEPTH_INDEX;
            options.push({
                value: node.id,
                label: tooDeep ? formatText(text.tooDeep, { name: node.label }) : node.label,
                disabled: tooDeep,
            });
        }
        // An archived parent still assigned on edit stays visible-as-is.
        if (editing?.parent_id && !flat.some((node) => node.id === editing.parent_id)) {
            options.push({ value: editing.parent_id, label: text.inactiveParent, disabled: true });
        }
        return options;
    }, [flat, tree, editing, text]);

    const parentFilterOptions = useMemo(
        () => flat.map((node) => ({ value: node.id, label: node.label })),
        [flat]
    );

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
            else if (!COMMERCIAL_CODE_PATTERN.test(code))
                problems.code = "codeFormat";
        }
        if (!name) problems.name = "nameRequired";
        else if (name.length > REGION_NAME_MAX_LENGTH)
            problems.name = "nameTooLong";
        if (Object.keys(problems).length > 0) {
            setFieldErrors(problems);
            return;
        }
        const parentId = draft.parentId || null;
        try {
            if (editing) {
                const patch: RegionUpdate = {};
                if (name !== editing.name) patch.name = name;
                if (draft.level !== editing.level) patch.level = draft.level;
                // `parent_id: null` moves the node to the root.
                if (parentId !== (editing.parent_id ?? null)) patch.parent_id = parentId;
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
                    level: draft.level,
                    parent_id: parentId,
                });
                notify.success(text.added);
            }
            resetForm();
            bump();
        } catch (error: any) {
            handleServerError(error, common.saveFailed);
        }
    };

    const handleArchive = (row: Region) => {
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

    const handleRestore = async (row: Region) => {
        try {
            await updateMutation.mutateAsync({ id: row.id, data: { status: "active" } });
            notify.success(text.restoredToast);
            bump();
        } catch (error: any) {
            notify.error(common.activateFailed, { description: error?.message });
        }
    };

    /** Idempotent BY CODE: a second run creates nothing (`created: 0`). */
    const handleReferenceImport = async () => {
        try {
            const result = await referenceImport.mutateAsync();
            notify.success(
                result.created > 0 ? pluralText(text.imported, result.created, locale) : text.importedNone,
                {
                    description:
                        result.skipped > 0
                            ? pluralText(text.importedSkipped, result.skipped, locale)
                            : text.importedDescription,
                }
            );
            bump();
        } catch (error: any) {
            notify.error(text.importFailed, { description: error?.message });
        }
    };

    /** ALWAYS a dry run first: the report is what the user confirms against. */
    const handleCrmPreview = async () => {
        try {
            const report = await crmImport.mutateAsync({
                levels: [...CRM_IMPORT_LEVELS],
                dry_run: true,
            });
            setCrmReport(report);
        } catch (error: any) {
            notify.error(text.matchReadFailed, { description: error?.message });
        }
    };

    const handleCrmConfirm = async () => {
        try {
            const result = await crmImport.mutateAsync({
                levels: [...CRM_IMPORT_LEVELS],
                dry_run: false,
            });
            setCrmReport(null);
            notify.success(pluralText(text.matched, result.updated, locale), {
                description:
                    result.unmatched.length > 0
                        ? pluralText(text.matchedRest, result.unmatched.length, locale)
                        : text.matchedAll,
            });
            bump();
        } catch (error: any) {
            notify.error(text.matchFailed, { description: error?.message });
        }
    };

    const handleStateChange = useCallback((state: SuperTableState) => {
        const page = state.pagination.pageIndex + 1;
        const sort = state.sorting?.[0];
        const parent = state.filters?.parent_id;
        const level = state.filters?.level;
        setParams((prev) => {
            const next: RegionListParams = {
                page,
                limit: state.pagination.pageSize,
                search: state.globalFilter || "",
                include_inactive: Boolean(state.filters?.include_inactive),
                level: typeof level === "string" && level ? (level as RegionLevel) : undefined,
                parent_id: typeof parent === "string" && parent ? parent : undefined,
                sort_by: (sort?.id as RegionSortBy) ?? "name",
                sort_order: sort ? (sort.desc ? "desc" : "asc") : "asc",
                include_total: page === 1,
            };
            return sameParams(prev, next) ? prev : next;
        });
    }, []);

    const columns = useMemo<MRT_ColumnDef<Region>[]>(
        () => [
            { accessorKey: "name", header: common.name, size: 220 },
            {
                // The flat list does not indent (branches interleave under
                // OFFSET/LIMIT); the path says where a row sits.
                accessorKey: "path",
                header: text.path,
                size: 300,
                enableSorting: false,
                Cell: ({ cell }) => <span className="text-gray-600">{cell.getValue<string>()}</span>,
            },
            {
                accessorKey: "code",
                header: common.code,
                size: 130,
                Cell: ({ cell }) => <span className="font-mono text-xs">{cell.getValue<string>()}</span>,
            },
            {
                id: "level",
                accessorFn: (row) => valueLabel(text.levels, row.level),
                header: text.level,
                size: 150,
            },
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
        [text, common]
    );

    const saving = createMutation.isPending || updateMutation.isPending;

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
                        inputProps={{ maxLength: REGION_CODE_MAX_LENGTH }}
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
                        inputProps={{ maxLength: REGION_NAME_MAX_LENGTH }}
                        error={!!fieldErrors.name}
                        helperText={errorText("name") ?? text.nameHint}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-xs font-medium">{text.level}</label>
                    <AppSelect
                        isBgWhite
                        fullWidth
                        value={draft.level}
                        options={levelOptions}
                        onChange={(e) => setDraft({ ...draft, level: e.target.value as RegionLevel })}
                        error={!!fieldErrors.level}
                        helperText={errorText("level")}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-xs font-medium">{text.parent}</label>
                    <AppSelect
                        isBgWhite
                        fullWidth
                        value={draft.parentId}
                        options={parentOptions}
                        onChange={(e) => setDraft({ ...draft, parentId: e.target.value as string })}
                        error={!!fieldErrors.parent_id}
                        helperText={errorText("parent_id")}
                    />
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
                    <li>{text.infoPrices}</li>
                    <li>{richText(text.infoImport, { action: <strong>{text.import}</strong> })}</li>
                    <li>
                        {richText(text.infoMatch, {
                            action: <strong>{text.match}</strong>,
                            never: <strong>{text.infoMatchNever}</strong>,
                        })}
                    </li>
                    <li>{t.catalogSettings.categories.infoCode}</li>
                </ul>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
                <AppButton
                    variantStyle="outline"
                    onClick={handleReferenceImport}
                    disabled={referenceImport.isPending}
                    isLoading={referenceImport.isPending}
                >
                    <Download className="mr-1.5 h-4 w-4" />
                    {text.import}
                </AppButton>
                <AppButton
                    variantStyle="outline"
                    onClick={handleCrmPreview}
                    disabled={crmImport.isPending}
                    isLoading={crmImport.isPending && crmReport === null}
                >
                    <Wand2 className="mr-1.5 h-4 w-4" />
                    {text.match}
                </AppButton>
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

            <SuperTable<Region>
                tableId="regions-table"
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
                filters={[
                    { id: "include_inactive", label: common.showArchived, type: "boolean" },
                    {
                        id: "level",
                        label: text.level,
                        type: "select",
                        options: levelOptions,
                        anyLabel: text.anyLevel,
                    },
                    {
                        id: "parent_id",
                        label: text.parent,
                        type: "select",
                        options: parentFilterOptions,
                        anyLabel: text.anyParent,
                    },
                ]}
                rowActions={[
                    {
                        id: "edit",
                        label: common.edit,
                        icon: <Pencil size={16} />,
                        onClick: (row) => beginEdit(row),
                    },
                    {
                        id: "restore",
                        label: common.activateAgain,
                        icon: <RotateCcw size={16} />,
                        hidden: (row) => row.status === "active",
                        // The tree holds every ACTIVE node, so a parent missing
                        // from it is archived.
                        disabled: (row) =>
                            row.parent_id && !findNode(tree ?? [], row.parent_id)
                                ? text.parentArchived
                                : false,
                        onClick: (row) => handleRestore(row),
                    },
                    {
                        id: "archive",
                        label: common.archive,
                        icon: <Archive size={16} />,
                        destructive: true,
                        hidden: (row) => row.status !== "active",
                        onClick: (row) => handleArchive(row),
                    },
                ]}
                renderEmptyState={({ hasActiveFilters, hasSearch }) => (
                    <EmptyState
                        icon={Map}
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

            {/* The dry-run report. The server computed these numbers with the
                SAME code the real run uses, so what is confirmed here is what
                happens - the bulk-price dialog's contract. */}
            <AppDialog
                open={crmReport !== null}
                onClose={() => setCrmReport(null)}
                title={text.preview.title}
                description={text.preview.description}
                maxWidth="sm"
                actions={
                    <>
                        <AppButton variantStyle="outline" onClick={() => setCrmReport(null)}>
                            {common.cancel}
                        </AppButton>
                        <AppButton
                            onClick={handleCrmConfirm}
                            disabled={crmImport.isPending || (crmReport?.updated ?? 0) === 0}
                            isLoading={crmImport.isPending}
                        >
                            {text.preview.apply}
                        </AppButton>
                    </>
                }
            >
                {crmImport.isPending && crmReport === null ? (
                    <div className="flex items-center justify-center py-8">
                        <Spinner />
                    </div>
                ) : (
                    crmReport && (
                        <div className="flex flex-col gap-4">
                            <div className="grid grid-cols-3 gap-3 text-center">
                                <div className="rounded-lg border bg-muted/40 p-3">
                                    <p className="text-lg font-semibold">{crmReport.matched}</p>
                                    <p className="text-xs text-muted-foreground">{text.preview.matched}</p>
                                </div>
                                <div className="rounded-lg border bg-muted/40 p-3">
                                    <p className="text-lg font-semibold">{crmReport.updated}</p>
                                    <p className="text-xs text-muted-foreground">{text.preview.updated}</p>
                                </div>
                                <div className="rounded-lg border bg-muted/40 p-3">
                                    <p className="text-lg font-semibold">{crmReport.skipped}</p>
                                    <p className="text-xs text-muted-foreground">{text.preview.skipped}</p>
                                </div>
                            </div>

                            {crmReport.updated === 0 && (
                                <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                                    {formatText(text.preview.nothing, { action: text.import })}
                                </p>
                            )}

                            <div>
                                <p className="mb-1.5 text-xs font-medium">
                                    {formatText(text.preview.unmatched, { count: crmReport.unmatched.length })}
                                </p>
                                {crmReport.unmatched.length === 0 ? (
                                    <p className="text-xs text-muted-foreground">
                                        {text.preview.allMatched}
                                    </p>
                                ) : (
                                    <>
                                        <p className="mb-2 text-xs text-muted-foreground">
                                            {text.preview.unmatchedHelp}
                                        </p>
                                        <div className="max-h-56 overflow-y-auto rounded-lg border">
                                            <table className="w-full text-xs">
                                                <thead className="bg-muted/40 text-left">
                                                    <tr>
                                                        <th className="px-3 py-2 font-medium">{text.preview.value}</th>
                                                        <th className="px-3 py-2 font-medium">{text.level}</th>
                                                        <th className="px-3 py-2 text-right font-medium">
                                                            {text.preview.rows}
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {crmReport.unmatched.map((entry) => (
                                                        <tr
                                                            key={`${entry.level}:${entry.value}`}
                                                            className="border-t"
                                                        >
                                                            <td className="px-3 py-1.5">{entry.value}</td>
                                                            <td className="px-3 py-1.5 text-muted-foreground">
                                                                {valueLabel(text.levels, entry.level)}
                                                            </td>
                                                            <td className="px-3 py-1.5 text-right">
                                                                {entry.count}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    )
                )}
            </AppDialog>
        </div>
    );
}
