"use client";

// components/support/flows/FlowsListClient.tsx
// Flows list (F1): every automation flow of the tenant with status/version,
// a "New Flow" dialog (name + channel scope + trigger), and delete. Rows open
// the visual studio. Gated on conversations:routing:manage (same gate as the
// backend /support/flows endpoints).

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Plus, ShieldAlert, Trash2, Workflow } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperTable, MRT_ColumnDef } from "@/components/ui/super-table";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { notify } from "@/lib/notifications";
import { handleError } from "@/lib/utils/errorHandler";
import { usePermission } from "@/lib/hooks/usePermission";
import { useCreateFlow, useDeleteFlow, useFlows } from "@/lib/hooks/useFlows";
import type { FlowChannel, FlowSummary, FlowTriggerType } from "@/lib/api/flows";
import { useT } from "@/lib/hooks/useT";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";
import { formatText, valueLabel } from "@/lib/utils/language";
import { FLOW_CHANNELS, KeywordsInput, TRIGGER_TYPES } from "./FlowPropertiesPanel";
import { makeGraphId } from "./flowGraph";

function StatusBadge({ status }: { status: FlowSummary["status"] }) {
    const labels = useT().t.flows.statuses;
    return status === "published" ? (
        <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">
            {labels.published}
        </span>
    ) : (
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-600">
            {labels.draft}
        </span>
    );
}

export default function FlowsListClient() {
    const router = useRouter();
    const { t, language, nav } = useT();
    const text = t.flows;
    const { can } = usePermission();
    const canManage = can("conversations:routing:manage");

    const { data: flows = [], isLoading, isError, refetch } = useFlows();
    const createMutation = useCreateFlow();
    const deleteMutation = useDeleteFlow();

    // ---- New Flow dialog state ---------------------------------------------
    const [createOpen, setCreateOpen] = useState(false);
    const [name, setName] = useState("");
    const [channels, setChannels] = useState<FlowChannel[]>(["whatsapp"]);
    const [triggerType, setTriggerType] = useState<FlowTriggerType>("inbound_first");
    const [keywords, setKeywords] = useState<string[]>([]);
    const [deleteTarget, setDeleteTarget] = useState<FlowSummary | null>(null);

    const openCreate = () => {
        setName("");
        setChannels(["whatsapp"]);
        setTriggerType("inbound_first");
        setKeywords([]);
        setCreateOpen(true);
    };

    const toggleChannel = (channel: FlowChannel) => {
        setChannels((current) =>
            current.includes(channel)
                ? current.filter((c) => c !== channel)
                : [...current, channel]
        );
    };

    const handleCreate = async () => {
        if (!name.trim()) {
            notify.warning(text.toasts.validation, { description: text.toasts.nameRequired });
            return;
        }
        if (channels.length === 0) {
            notify.warning(text.toasts.validation, {
                description: text.toasts.channelRequired,
            });
            return;
        }
        if (triggerType === "keyword" && keywords.length === 0) {
            notify.warning(text.toasts.validation, {
                description: text.toasts.keywordRequired,
            });
            return;
        }
        try {
            const created = await createMutation.mutateAsync({
                name: name.trim(),
                channel_scope: channels,
                trigger_config:
                    triggerType === "keyword"
                        ? { type: triggerType, keywords }
                        : { type: triggerType },
                // Seed the canvas with its (single, undeletable) trigger node
                // so the studio always opens with the starting point in place.
                graph: {
                    nodes: [
                        {
                            id: makeGraphId("trigger"),
                            type: "trigger",
                            position: { x: 260, y: 40 },
                            data: {},
                        },
                    ],
                    edges: [],
                },
            });
            setCreateOpen(false);
            notify.success(text.toasts.created, { description: text.toasts.opening });
            router.push(`/support/flows/${created.id}/studio`);
        } catch (error) {
            notify.error(text.toasts.error, { description: handleError(error, "Create Flow") });
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            await deleteMutation.mutateAsync(deleteTarget.id);
            notify.success(text.toasts.deleted);
            setDeleteTarget(null);
        } catch (error) {
            notify.error(text.toasts.error, { description: handleError(error, "Delete Flow") });
        }
    };

    const columns = useMemo<MRT_ColumnDef<FlowSummary>[]>(
        () => [
            {
                accessorKey: "name",
                header: text.list.columns.name,
                Cell: ({ row }) => (
                    <div>
                        <span className="font-semibold text-gray-800">{row.original.name}</span>
                        {row.original.description && (
                            <p className="line-clamp-1 text-xs text-gray-400">
                                {row.original.description}
                            </p>
                        )}
                    </div>
                ),
            },
            {
                id: "channels",
                accessorFn: (row) =>
                    (row.channel_scope ?? []).map((c) => valueLabel(text.channels, c)).join(", "),
                header: text.list.columns.channels,
                Cell: ({ row }) => (
                    <div className="flex flex-wrap gap-1">
                        {(row.original.channel_scope ?? []).map((c) => (
                            <span
                                key={c}
                                className="inline-flex items-center rounded-full bg-[#5479EE]/10 px-2 py-0.5 text-xs font-medium text-[#3f5fd0]"
                            >
                                {valueLabel(text.channels, c)}
                            </span>
                        ))}
                    </div>
                ),
            },
            {
                id: "trigger",
                accessorFn: (row) => {
                    const type = row.trigger_config?.type;
                    return type ? valueLabel(text.triggers, type) : "-";
                },
                header: text.list.columns.trigger,
            },
            {
                accessorKey: "status",
                header: text.list.columns.status,
                Cell: ({ row }) => <StatusBadge status={row.original.status} />,
            },
            {
                accessorKey: "version",
                header: text.list.columns.version,
                Cell: ({ row }) => <span className="text-gray-600">v{row.original.version}</span>,
            },
            {
                id: "updated_at",
                accessorFn: (row) => row.updated_at,
                header: text.list.columns.updated,
                Cell: ({ row }) => {
                    const raw = row.original.updated_at;
                    const date = raw ? new Date(raw) : null;
                    return (
                        <span className="text-gray-500">
                            {date && !Number.isNaN(date.getTime())
                                ? format(date, "d MMM yyyy, HH:mm", {
                                      locale: dateFnsLocale(language),
                                  })
                                : "-"}
                        </span>
                    );
                },
            },
        ],
        [text, language]
    );

    if (!canManage) {
        return (
            <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 text-center">
                <ShieldAlert className="h-8 w-8 text-gray-300" />
                <h1 className="text-lg font-semibold text-gray-900">{text.noAccessTitle}</h1>
                <p className="max-w-sm text-sm text-gray-500">{text.noAccessList}</p>
            </div>
        );
    }

    return (
        <div className="mx-auto w-full max-w-full space-y-6 px-4 pt-6 sm:px-6 md:px-8">
            <PageHeader
                title={text.title}
                description={text.description}
                breadcrumbs={[{ label: nav("Support") }, { label: nav("Flows") }]}
                actions={
                    <AppButton onClick={openCreate} startIcon={<Plus size={16} />}>
                        {text.newFlow}
                    </AppButton>
                }
            />

            <SuperTable<FlowSummary>
                entityLabel={text.entity}
                searchPlaceholder={text.searchPlaceholder}
                tableId="support-flows-table"
                urlKey=""
                columns={columns}
                data={flows}
                isLoading={isLoading}
                isError={isError}
                errorMessage={text.list.loadFailed}
                onRetry={() => refetch()}
                // The name is the way into the studio: a real link, so
                // middle-click and open-in-new-tab work. Row click stays on top
                // as a mouse convenience.
                primaryColumn={{
                    accessorKey: "name",
                    href: (row) => `/support/flows/${row.id}/studio`,
                }}
                onRowClick={(row) => router.push(`/support/flows/${row.id}/studio`)}
                rowActions={[
                    {
                        id: "delete",
                        label: text.list.delete,
                        icon: <Trash2 size={16} />,
                        destructive: true,
                        onClick: (row) => setDeleteTarget(row),
                    },
                ]}
                renderEmptyState={() => (
                    <EmptyState
                        icon={Workflow}
                        title={text.list.emptyTitle}
                        description={text.list.emptyDescription}
                        action={{
                            label: text.newFlow,
                            onClick: openCreate,
                            icon: <Plus size={16} />,
                        }}
                    />
                )}
                features={{          urlSync: true,
 columnFilters: false }}
            />

            {/* ---- New Flow dialog ---- */}
            <Dialog
                open={createOpen}
                onOpenChange={(next) => {
                    if (!next && !createMutation.isPending) setCreateOpen(false);
                }}
                maxWidth="sm"
            >
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{text.create.title}</DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4">
                        <AppInput
                            isBgWhite
                            fullWidth
                            label={text.create.name}
                            required
                            placeholder={text.create.namePlaceholder}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />

                        <div>
                            <p className="mb-1.5 text-sm font-medium text-gray-600">
                                {text.create.channels} <span className="text-red-500">*</span>
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {FLOW_CHANNELS.map((c) => {
                                    const active = channels.includes(c);
                                    return (
                                        <button
                                            key={c}
                                            type="button"
                                            onClick={() => toggleChannel(c)}
                                            aria-pressed={active}
                                            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                                                active
                                                    ? "border-[#5479EE] bg-[#5479EE]/10 text-[#3f5fd0]"
                                                    : "border-gray-200 bg-white text-gray-500 hover:bg-gray-50"
                                            }`}
                                        >
                                            {text.channels[c]}
                                        </button>
                                    );
                                })}
                            </div>
                            <p className="mt-1 text-xs text-gray-400">{text.create.channelsHint}</p>
                        </div>

                        <AppSelect
                            isBgWhite
                            fullWidth
                            label={text.create.trigger}
                            value={triggerType}
                            options={TRIGGER_TYPES.map((value) => ({ value, label: text.triggers[value] }))}
                            onChange={(e) => setTriggerType(e.target.value as FlowTriggerType)}
                        />

                        {triggerType === "keyword" && (
                            <div>
                                <p className="mb-1.5 text-sm font-medium text-gray-600">
                                    {text.create.keywords} <span className="text-red-500">*</span>
                                </p>
                                <KeywordsInput value={keywords} onChange={setKeywords} />
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <AppButton
                            variantStyle="outline"
                            color="gray"
                            onClick={() => setCreateOpen(false)}
                            disabled={createMutation.isPending}
                        >
                            {text.create.cancel}
                        </AppButton>
                        <AppButton
                            onClick={handleCreate}
                            disabled={createMutation.isPending}
                            isLoading={createMutation.isPending}
                        >
                            {text.create.submit}
                        </AppButton>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ConfirmationPopup
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleConfirmDelete}
                title={text.deleteConfirm.title}
                description={formatText(
                    deleteTarget?.status === "published"
                        ? text.deleteConfirm.published
                        : text.deleteConfirm.draft,
                    { name: deleteTarget?.name ?? "" }
                )}
                confirmText={text.deleteConfirm.confirm}
                cancelText={text.deleteConfirm.cancel}
                variant="danger"
                isLoading={deleteMutation.isPending}
            />
        </div>
    );
}
