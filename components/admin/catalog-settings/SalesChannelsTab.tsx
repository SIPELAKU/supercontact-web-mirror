"use client";

// components/admin/catalog-settings/SalesChannelsTab.tsx
//
// Sales channels (Phase 3, spec I2): the `UnitsTab.tsx` manager, on the lazy
// SuperTable. Four channels are seeded per company by the migration
// (WHATSAPP / WEB_WIDGET / EMAIL / DIRECT), so this list is never empty and the
// quotation form's channel picker works on day one for every tenant (spec A20).
//
// The omnichannel link is the one non-obvious rule: only a `whatsapp` /
// `web_widget` / `email` channel can carry one, and only an account of the
// MATCHING type - the two vocabularies overlap in exactly three values
// (spec A25). The control is disabled WITH ITS REASON rather than letting a
// user pick something the server will 400.

import { useCallback, useEffect, useMemo, useState } from "react";
import { Chip } from "@mui/material";
import { Archive, Pencil, Plus, Radio, RotateCcw, Save, X } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { EmptyState } from "@/components/ui/empty-state";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import { SuperTable, type MRT_ColumnDef, type SuperTableState } from "@/components/ui/super-table";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText, valueLabel } from "@/lib/utils/language";
import { extractFieldErrors } from "@/lib/api/catalog-http";
import {
    useArchiveSalesChannel,
    useCreateSalesChannel,
    useSalesChannels,
    useUpdateSalesChannel,
} from "@/lib/hooks/useCommercialContext";
import { useAccounts } from "@/lib/hooks/useOmnichannel";
import {
    COMMERCIAL_CODE_PATTERN,
    COMMERCIAL_NAME_MAX_LENGTH,
    SALES_CHANNEL_CODE_MAX_LENGTH,
    SALES_CHANNEL_TYPES,
    canLinkOmnichannelAccount,
} from "@/lib/constants/commercial-context";
import type {
    SalesChannel,
    SalesChannelListParams,
    SalesChannelSortBy,
    SalesChannelType,
    SalesChannelUpdate,
} from "@/lib/types/CommercialContext";

interface Draft {
    code: string;
    name: string;
    channelType: SalesChannelType;
    omnichannelAccountId: string;
}

const EMPTY_DRAFT: Draft = {
    code: "",
    name: "",
    channelType: "direct",
    omnichannelAccountId: "",
};

// `limit` MUST equal the table's batch size (25) - the SuperTable README rule.
const INITIAL_PARAMS: SalesChannelListParams = {
    page: 1,
    limit: 25,
    search: "",
    include_inactive: false,
    sort_by: "name",
    sort_order: "asc",
    include_total: true,
};

function sameParams(a: SalesChannelListParams, b: SalesChannelListParams): boolean {
    return (
        a.page === b.page &&
        a.limit === b.limit &&
        a.search === b.search &&
        a.include_inactive === b.include_inactive &&
        a.channel_type === b.channel_type &&
        a.sort_by === b.sort_by &&
        a.sort_order === b.sort_order
    );
}

export default function SalesChannelsTab() {
    const { t } = useT();
    const text = t.catalogSettings.channels;
    const common = t.catalogSettings.common;
    const [params, setParams] = useState<SalesChannelListParams>(INITIAL_PARAMS);
    const { data, isLoading, isFetching, isError, refetch } = useSalesChannels(params);
    const rows: SalesChannel[] = data?.items ?? [];

    const createMutation = useCreateSalesChannel();
    const updateMutation = useUpdateSalesChannel();
    const archiveMutation = useArchiveSalesChannel();
    const { confirm, confirmationPopup } = useConfirmationPopup();

    const [editing, setEditing] = useState<SalesChannel | null>(null);
    const [adding, setAdding] = useState(false);
    const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    /** Local problems are kept as marks (keys of `catalogSettings.errors`); an
     *  API message shows as it came. */
    const errorText = (field: string) => valueLabel(t.catalogSettings.errors, fieldErrors[field]) || undefined;
    // Bumped after every mutation so the lazy list restarts from batch 1.
    const [mutationSeq, setMutationSeq] = useState(0);
    const bump = () => setMutationSeq((s) => s + 1);

    const linkable = canLinkOmnichannelAccount(draft.channelType);
    // The disabled control says why, never a silent no-op.
    const linkDisabledReason = linkable
        ? null
        : formatText(text.linkDisabled, { type: text.types[draft.channelType] });
    const typeOptions = SALES_CHANNEL_TYPES.map((value) => ({ value, label: text.types[value] }));
    // Only accounts of the MATCHING type are fetched, so a mismatched pick is
    // not merely refused - it is never offered.
    const { data: accounts } = useAccounts(linkable ? draft.channelType : undefined, false);

    // Switching to a type no account can serve drops a link that would 400.
    useEffect(() => {
        if (!linkable && draft.omnichannelAccountId) {
            setDraft((prev) => ({ ...prev, omnichannelAccountId: "" }));
        }
    }, [linkable, draft.omnichannelAccountId]);

    const accountOptions = useMemo(() => {
        const options = (accounts ?? []).map((account) => ({
            value: account.id,
            label: account.display_name || account.channel_identifier || account.id,
        }));
        // An account already linked but now inactive (or of another type after
        // an edit) stays visible-as-is, so the editor never silently clears it.
        if (
            draft.omnichannelAccountId &&
            !options.some((option) => option.value === draft.omnichannelAccountId)
        ) {
            options.unshift({
                value: draft.omnichannelAccountId,
                label: editing?.omnichannel_account?.display_name ?? text.linkedInactive,
            });
        }
        return [{ value: "", label: text.noAccount }, ...options];
    }, [accounts, draft.omnichannelAccountId, editing, text]);

    const resetForm = () => {
        setEditing(null);
        setAdding(false);
        setDraft(EMPTY_DRAFT);
        setFieldErrors({});
    };

    const beginEdit = (row: SalesChannel) => {
        setAdding(false);
        setEditing(row);
        setDraft({
            code: row.code,
            name: row.name,
            channelType: row.channel_type,
            omnichannelAccountId: row.omnichannel_account_id ?? "",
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
        const accountId = linkable ? draft.omnichannelAccountId || null : null;
        try {
            if (editing) {
                const patch: SalesChannelUpdate = {};
                if (name !== editing.name) patch.name = name;
                if (draft.channelType !== editing.channel_type) patch.channel_type = draft.channelType;
                if (accountId !== (editing.omnichannel_account_id ?? null))
                    patch.omnichannel_account_id = accountId;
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
                    channel_type: draft.channelType,
                    omnichannel_account_id: accountId,
                });
                notify.success(text.added);
            }
            resetForm();
            bump();
        } catch (error: any) {
            handleServerError(error, common.saveFailed);
        }
    };

    const handleArchive = (row: SalesChannel) => {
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

    const handleRestore = async (row: SalesChannel) => {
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
        const channelType = state.filters?.channel_type;
        setParams((prev) => {
            const next: SalesChannelListParams = {
                page,
                limit: state.pagination.pageSize,
                search: state.globalFilter || "",
                include_inactive: Boolean(state.filters?.include_inactive),
                channel_type:
                    typeof channelType === "string" && channelType
                        ? (channelType as SalesChannelType)
                        : undefined,
                sort_by: (sort?.id as SalesChannelSortBy) ?? "name",
                sort_order: sort ? (sort.desc ? "desc" : "asc") : "asc",
                include_total: page === 1,
            };
            return sameParams(prev, next) ? prev : next;
        });
    }, []);

    const columns = useMemo<MRT_ColumnDef<SalesChannel>[]>(
        () => [
            { accessorKey: "name", header: common.name, size: 220 },
            {
                accessorKey: "code",
                header: common.code,
                size: 150,
                Cell: ({ cell }) => <span className="font-mono text-xs">{cell.getValue<string>()}</span>,
            },
            {
                id: "channel_type",
                accessorFn: (row) => valueLabel(text.types, row.channel_type),
                header: text.type,
                size: 150,
            },
            {
                id: "omnichannel_account",
                accessorFn: (row) => row.omnichannel_account?.display_name ?? "",
                header: text.account,
                size: 240,
                enableSorting: false,
                Cell: ({ row }) => {
                    const account = row.original.omnichannel_account;
                    if (!account) return <span className="text-gray-400">-</span>;
                    return (
                        <span className="flex flex-col">
                            <span>{account.display_name ?? account.channel_identifier ?? account.id}</span>
                            {!account.is_active && (
                                <span className="text-[11px] text-amber-600">{text.inactiveAccount}</span>
                            )}
                        </span>
                    );
                },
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
                        inputProps={{ maxLength: SALES_CHANNEL_CODE_MAX_LENGTH }}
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
                        helperText={errorText("name")}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-xs font-medium">{text.channelType}</label>
                    <AppSelect
                        isBgWhite
                        fullWidth
                        value={draft.channelType}
                        options={typeOptions}
                        onChange={(e) =>
                            setDraft({ ...draft, channelType: e.target.value as SalesChannelType })
                        }
                        error={!!fieldErrors.channel_type}
                        helperText={errorText("channel_type")}
                    />
                </div>
                <div>
                    <label className="mb-1 block text-xs font-medium">{text.account}</label>
                    <AppSelect
                        isBgWhite
                        fullWidth
                        value={draft.omnichannelAccountId}
                        options={accountOptions}
                        disabled={!linkable}
                        onChange={(e) =>
                            setDraft({ ...draft, omnichannelAccountId: e.target.value as string })
                        }
                        error={!!fieldErrors.omnichannel_account_id}
                        helperText={errorText("omnichannel_account_id") ?? linkDisabledReason ?? text.accountHint}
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
                    <li>{text.infoSeeded}</li>
                    <li>{text.infoLink}</li>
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

            <SuperTable<SalesChannel>
                tableId="sales-channels-table"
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
                        id: "channel_type",
                        label: text.channelType,
                        type: "select",
                        options: typeOptions,
                        anyLabel: text.anyType,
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
                        icon={Radio}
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
