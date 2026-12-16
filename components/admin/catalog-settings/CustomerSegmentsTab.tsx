"use client";

// components/admin/catalog-settings/CustomerSegmentsTab.tsx
//
// Customer segments (Phase 3, spec I2): the `PriceListsTab.tsx` manager on the
// lazy SuperTable, with the name as a real anchor (`primaryColumn`) into the
// detail page that carries the criteria builder.
//
// A segment is never picked by a user - it is EVALUATED at quote time and its
// membership is never persisted (spec A12) - which is why reads as well as
// writes are gated on `sales:config:manage` (spec A27) and why this list shows
// what a segment READS rather than who is in it. There is no member count to
// show, and inventing one would mean the persisted membership table the plan
// forbids.
//
// Priority is HIGHER-WINS, the price-list convention, and it decides which
// segment a quotation stores when several match (spec A10/A11).
//
// CREATE CARRIES THE CRITERIA BUILDER. `CustomerSegmentCreateRequest.criteria`
// is REQUIRED and `validate_segment_criteria` refuses `{"all": []}` outright
// (A14: an empty criteria matches nobody, so accepting one would let a user
// save a segment that can never fire and never says so) - so posting an empty
// criteria on create is a 422 every time, and the segment could never be
// created at all. The first condition is therefore collected here; every LATER
// edit of the criteria happens on the detail page.

import { useCallback, useMemo, useState } from "react";
import { Chip } from "@mui/material";
import { Archive, Layers, Pencil, Plus, RotateCcw, Save, X } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { EmptyState } from "@/components/ui/empty-state";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import { SuperTable, type MRT_ColumnDef, type SuperTableState } from "@/components/ui/super-table";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText, valueLabel } from "@/lib/utils/language";
import { extractFieldErrors } from "@/lib/api/catalog-http";
import {
    useArchiveCustomerSegment,
    useCreateCustomerSegment,
    useCustomerSegments,
    useUpdateCustomerSegment,
} from "@/lib/hooks/useCommercialContext";
import {
    COMMERCIAL_CODE_PATTERN,
    COMMERCIAL_NAME_MAX_LENGTH,
    MAX_SEGMENT_CLAUSES,
    SEGMENT_CODE_MAX_LENGTH,
} from "@/lib/constants/commercial-context";
import SegmentCriteriaBuilder from "@/components/admin/catalog-settings/SegmentCriteriaBuilder";
import {
    customFieldKeyOf,
    describeCriteria,
    serializeSegmentClauses,
    type SegmentClauseDraft,
} from "@/lib/utils/segmentCriteria";
import type {
    CustomerSegment,
    CustomerSegmentListParams,
    CustomerSegmentSortBy,
    CustomerSegmentUpdate,
} from "@/lib/types/CommercialContext";

interface Draft {
    code: string;
    name: string;
    priority: string;
}

const EMPTY_DRAFT: Draft = { code: "", name: "", priority: "0" };

// `limit` MUST equal the table's batch size (25) - the SuperTable README rule.
const INITIAL_PARAMS: CustomerSegmentListParams = {
    page: 1,
    limit: 25,
    search: "",
    include_inactive: false,
    sort_by: "priority",
    sort_order: "desc",
    include_total: true,
};

function sameParams(a: CustomerSegmentListParams, b: CustomerSegmentListParams): boolean {
    return (
        a.page === b.page &&
        a.limit === b.limit &&
        a.search === b.search &&
        a.include_inactive === b.include_inactive &&
        a.sort_by === b.sort_by &&
        a.sort_order === b.sort_order
    );
}

export default function CustomerSegmentsTab() {
    const { t } = useT();
    const text = t.catalogSettings.segments;
    const common = t.catalogSettings.common;
    const [params, setParams] = useState<CustomerSegmentListParams>(INITIAL_PARAMS);
    const { data, isLoading, isFetching, isError, refetch } = useCustomerSegments(params);
    const rows: CustomerSegment[] = useMemo(() => data?.items ?? [], [data]);

    const createMutation = useCreateCustomerSegment();
    const updateMutation = useUpdateCustomerSegment();
    const archiveMutation = useArchiveCustomerSegment();
    const { confirm, confirmationPopup } = useConfirmationPopup();

    const [editing, setEditing] = useState<CustomerSegment | null>(null);
    const [adding, setAdding] = useState(false);
    const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
    // Create-only: the segment's first condition. Editing an existing
    // segment's criteria stays on the detail page.
    const [clauses, setClauses] = useState<SegmentClauseDraft[]>([]);
    // A key of `text.criteriaErrors`, or an API message as it came.
    const [criteriaError, setCriteriaError] = useState<string | null>(null);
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
        setClauses([]);
        setCriteriaError(null);
        setFieldErrors({});
    };

    const beginEdit = (row: CustomerSegment) => {
        setAdding(false);
        setEditing(row);
        setDraft({ code: row.code, name: row.name, priority: String(row.priority ?? 0) });
        setClauses([]);
        setCriteriaError(null);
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
            else if (!COMMERCIAL_CODE_PATTERN.test(code))
                problems.code = "codeFormat";
        }
        if (!name) problems.name = "nameRequired";
        else if (name.length > COMMERCIAL_NAME_MAX_LENGTH)
            problems.name = "nameTooLong";
        if (Object.keys(problems).length > 0) {
            setFieldErrors(problems);
            return;
        }
        const priority = Number(draft.priority) || 0;

        // Create only: the API REQUIRES at least one clause, so an incomplete
        // builder is refused here with the same wording the detail page uses
        // rather than posting `{"all": []}` and reading back a bare 422.
        let criteria = null as ReturnType<typeof serializeSegmentClauses>;
        if (!editing) {
            criteria = serializeSegmentClauses(clauses);
            if (criteria === null) {
                setCriteriaError(clauses.length === 0 ? "required" : "incomplete");
                return;
            }
            if (criteria.all.length > MAX_SEGMENT_CLAUSES) {
                setCriteriaError("tooMany");
                return;
            }
            setCriteriaError(null);
        }

        try {
            if (editing) {
                const patch: CustomerSegmentUpdate = {};
                if (name !== editing.name) patch.name = name;
                if (priority !== editing.priority) patch.priority = priority;
                if (Object.keys(patch).length === 0) {
                    notify.info(common.noChanges);
                    resetForm();
                    return;
                }
                await updateMutation.mutateAsync({ id: editing.id, data: patch });
                notify.success(text.updated);
            } else {
                // `criteria` is non-null here: the guard above returned on
                // every incomplete builder, and the API refuses `{"all": []}`.
                await createMutation.mutateAsync({ code, name, priority, criteria: criteria! });
                notify.success(text.created, {
                    description: text.createdDescription,
                });
            }
            resetForm();
            bump();
        } catch (error: any) {
            const fe = extractFieldErrors(error);
            if (fe.criteria) setCriteriaError(fe.criteria);
            handleServerError(error, common.saveFailed);
        }
    };

    const handleArchive = (row: CustomerSegment) => {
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

    const handleRestore = async (row: CustomerSegment) => {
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
            const next: CustomerSegmentListParams = {
                page,
                limit: state.pagination.pageSize,
                search: state.globalFilter || "",
                include_inactive: Boolean(state.filters?.include_inactive),
                sort_by: (sort?.id as CustomerSegmentSortBy) ?? "priority",
                sort_order: sort ? (sort.desc ? "desc" : "asc") : "desc",
                include_total: page === 1,
            };
            return sameParams(prev, next) ? prev : next;
        });
    }, []);

    const columns = useMemo<MRT_ColumnDef<CustomerSegment>[]>(() => {
        // A custom field shows its key.
        const labelForField = (field: string) => customFieldKeyOf(field) ?? valueLabel(text.builder.fields, field);
        return [
            { accessorKey: "name", header: common.name, size: 220 },
            {
                accessorKey: "code",
                header: common.code,
                size: 140,
                Cell: ({ cell }) => <span className="font-mono text-xs">{cell.getValue<string>()}</span>,
            },
            { accessorKey: "priority", header: common.priority, size: 110 },
            {
                id: "criteria",
                accessorFn: (row) => describeCriteria(row.criteria, labelForField, text),
                header: text.conditions,
                size: 320,
                enableSorting: false,
                Cell: ({ row }) => {
                    const clauses = row.original.criteria?.all ?? [];
                    return (
                        <span className={clauses.length === 0 ? "text-amber-700" : "text-gray-900"}>
                            {describeCriteria(row.original.criteria, labelForField, text)}
                        </span>
                    );
                },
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
        ];
    }, [text, common]);

    const saving = createMutation.isPending || updateMutation.isPending;

    const editorRow = (
        <div className="flex flex-col gap-4 rounded-lg border bg-muted/40 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="sm:w-48">
                    <label className="mb-1 block text-xs font-medium">{common.code}</label>
                    <AppInput
                        isBgWhite
                        value={draft.code}
                        disabled={!!editing}
                        onChange={(e) => setDraft({ ...draft, code: e.target.value })}
                        placeholder={text.codePlaceholder}
                        inputProps={{ maxLength: SEGMENT_CODE_MAX_LENGTH }}
                        error={!!fieldErrors.code}
                        helperText={errorText("code") ?? (editing ? common.codeLocked : undefined)}
                    />
                </div>
                <div className="flex-1">
                    <label className="mb-1 block text-xs font-medium">{common.name}</label>
                    <AppInput
                        isBgWhite
                        value={draft.name}
                        onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                        placeholder={text.namePlaceholder}
                        inputProps={{ maxLength: COMMERCIAL_NAME_MAX_LENGTH }}
                        error={!!fieldErrors.name}
                        helperText={errorText("name")}
                    />
                </div>
                <div className="sm:w-40">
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
                <div className="flex gap-2 sm:pt-5">
                    <AppButton onClick={handleSave} disabled={saving}>
                        <Save className="mr-1.5 h-4 w-4" />
                        {common.save}
                    </AppButton>
                    <AppButton variantStyle="outline" onClick={resetForm} aria-label={common.cancel}>
                        <X className="h-4 w-4" />
                    </AppButton>
                </div>
            </div>

            {/* A new segment MUST carry at least one condition - the API
                refuses `{"all": []}` - so the builder is part of the create
                form. An existing segment's criteria is edited on its detail
                page, so the row stays compact when renaming. */}
            {!editing && (
                <div className="flex flex-col gap-2 border-t pt-3">
                    <label className="block text-xs font-medium">
                        {text.conditions} <span className="text-muted-foreground">{text.conditionsRule}</span>
                    </label>
                    <SegmentCriteriaBuilder
                        clauses={clauses}
                        onChange={(next) => {
                            setClauses(next);
                            setCriteriaError(null);
                        }}
                        disabled={saving}
                    />
                    {criteriaError && (
                        <p className="text-sm text-red-600">{valueLabel(text.criteriaErrors, criteriaError)}</p>
                    )}
                </div>
            )}
        </div>
    );

    return (
        <div className="flex flex-col gap-4">
            {confirmationPopup}
            <div className="rounded-lg border-l-4 border-l-sky-500 bg-sky-50 p-4 text-sm dark:bg-sky-950/30">
                <p className="font-medium">{text.infoTitle}</p>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-muted-foreground">
                    <li>{text.infoAll}</li>
                    <li>{text.infoPriority}</li>
                    <li>{text.infoEdit}</li>
                    <li>{text.infoNew}</li>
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

            <SuperTable<CustomerSegment>
                tableId="customer-segments-table"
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
                // A real anchor on the name: middle-click and open-in-new-tab
                // work, and the criteria builder lives behind it.
                primaryColumn={{
                    accessorKey: "name",
                    href: (row) => `/settings/sales/customer-segments/${row.id}`,
                }}
                filters={[
                    { id: "include_inactive", label: common.showArchived, type: "boolean" },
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
                        icon={Layers}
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
