"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AppButton } from "@/components/ui/app-button";
import SettingsPageHeader from "@/components/settings/SettingsPageHeader";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { richText } from "@/lib/utils/richText";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperTable, MRT_ColumnDef } from "@/components/ui/super-table";
import { handleError } from "@/lib/utils/errorHandler";
import { useIntegrations, useTestIntegrationConnection, useDeleteIntegration } from "@/lib/hooks/useIntegrations";
import { Integration, IntegrationProvider } from "@/lib/models/types";
import { notify } from "@/lib/notifications";
import { AlertCircle, CheckCircle2, HelpCircle, Pencil, Play, Plug, Plus, Trash2 } from "lucide-react";
import AddIntegrationModal from "./AddIntegrationModal";
import EditIntegrationModal from "./EditIntegrationModal";
import ConnectionStatusModal from "./ConnectionStatusModal";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";

// B6: pluggable adapter stubs - schema-reserved (see AVAILABLE_PROVIDERS
// below, which deliberately excludes these) but no client is wired up yet.
// Shown here so it's clear these are planned, not simply missing.
const COMING_SOON_PROVIDERS: IntegrationProvider[] = ["ahu_oss_npwp", "whatsapp_business"];

const PROVIDER_LABELS: Record<IntegrationProvider, string> = {
    google_maps: "Google Maps",
    llm_groq: "LLM (Groq)",
    llm_openai: "LLM (OpenAI)",
    llm_anthropic: "LLM (Anthropic)",
    social_firmographic: "Social / Firmographic",
    ahu_oss_npwp: "AHU / OSS / NPWP (Gov. Registry)",
    whatsapp_business: "WhatsApp Business",
    meta_graph: "Meta Graph (Facebook/Instagram)",
};

/** The provider's name. `names` is the dictionary's `integrations.providers`:
 *  the providers named by a description instead of a product name. */
export const providerLabel = (
    provider: IntegrationProvider,
    names: Partial<Record<IntegrationProvider, string>>
): string => names[provider] ?? PROVIDER_LABELS[provider];

// Providers a tenant can actually configure today - the rest are reserved in
// the schema for later so they can ship without a migration, but have no
// client wired up yet.
export const AVAILABLE_PROVIDERS: IntegrationProvider[] = ["google_maps", "llm_groq", "meta_graph"];

export const IntegrationsClient = () => {
    const { t, nav } = useT();
    const { integrations: text, connectionTest: connection } = t;
    const common = t.ticketSettings.common;
    const { data: response, isLoading, isError, error, refetch } = useIntegrations();
    const integrations = response?.data?.providers || [];

    useEffect(() => {
        if (isError && error) {
            const message = handleError(error, "Fetch Integrations");
            notify.error(text.loadFailedTitle, { description: message });
        }
        // Only a new error shows the toast; a language change does not repeat it.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isError, error]);

    const [openAdd, setOpenAdd] = useState(false);
    const [openEdit, setOpenEdit] = useState(false);
    const [openDelete, setOpenDelete] = useState(false);
    const deleteIntegrationMutation = useDeleteIntegration();
    const [openStatus, setOpenStatus] = useState(false);
    const [selected, setSelected] = useState<Integration | null>(null);

    const testConnectionMutation = useTestIntegrationConnection();

    // Ported as-is from the deleted DeleteIntegrationModal
    const handleConfirmDelete = async () => {
        if (!selected) return;
        try {
            await deleteIntegrationMutation.mutateAsync(selected.id);
            notify.success(text.deleted, { description: text.deletedDescription });
            refetch();
            setOpenDelete(false);
        } catch (err: any) {
            const message = handleError(err, "Delete Integration");
            notify.error(common.errorTitle, { description: message });
        }
    };

    const handleTestConnection = async (item: Integration) => {
        notify.info(connection.testing, {
            description: formatText(connection.testingDescription, { name: providerLabel(item.provider, text.providers) }),
        });
        try {
            const res = await testConnectionMutation.mutateAsync(item.id);
            if (res.success) {
                notify.success(connection.succeeded, { description: res.data.message });
            }
        } catch (err: any) {
            const message = handleError(err, "Test Connection");
            notify.error(connection.failed, { description: message, duration: 10000 });
        }
    };

    const handleEdit = (item: Integration) => {
        setSelected(item);
        setOpenEdit(true);
    };

    const handleDelete = (item: Integration) => {
        setSelected(item);
        setOpenDelete(true);
    };

    const handleViewLog = (item: Integration) => {
        setSelected(item);
        setOpenStatus(true);
    };

    const configuredProviders = integrations.map((i) => i.provider);
    const canAddMore = AVAILABLE_PROVIDERS.some((p) => !configuredProviders.includes(p));

    const columns = useMemo<MRT_ColumnDef<Integration>[]>(
        () => [
            {
                id: "provider",
                accessorFn: (row) => providerLabel(row.provider, text.providers),
                header: text.provider,
                Cell: ({ row }) => {
                    const item = row.original;
                    return (
                        <div className="flex flex-col gap-1">
                            <span className="font-medium text-gray-900">
                                {providerLabel(item.provider, text.providers)}
                            </span>
                            {item.status === "Error" ? (
                                <button
                                    onClick={() => handleViewLog(item)}
                                    className="flex items-center gap-1 text-xs text-red-500 hover:underline cursor-pointer"
                                >
                                    <AlertCircle size={12} className="text-red-500" />
                                    {connection.checkLog}
                                </button>
                            ) : item.status === "Active" ? (
                                <button
                                    onClick={() => handleViewLog(item)}
                                    className="flex items-center gap-1 text-xs text-emerald-500 hover:underline cursor-pointer"
                                >
                                    <CheckCircle2 size={12} className="text-emerald-500" />
                                    {connection.checkLog}
                                </button>
                            ) : (
                                <button
                                    onClick={() => handleViewLog(item)}
                                    className="flex items-center gap-1 text-xs text-gray-400 hover:underline cursor-pointer"
                                >
                                    <HelpCircle size={12} className="text-gray-400" />
                                    {connection.checkLog}
                                </button>
                            )}
                        </div>
                    );
                },
            },
            {
                accessorKey: "status",
                header: text.status,
                Cell: ({ row }) => (
                    <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${row.original.status === "Active"
                            ? "bg-emerald-100 text-emerald-600"
                            : row.original.status === "Error"
                                ? "bg-red-100 text-red-600"
                                : "bg-gray-100 text-gray-600"
                            }`}
                    >
                        {row.original.status}
                    </span>
                ),
            },
        ],
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [text, connection]
    );

    return (
        <div className="w-full flex flex-col gap-4 p-4 md:p-8">
            <SettingsPageHeader
                title={nav("Integrations")}
                breadcrumbs={[
                    { label: nav("Settings"), href: "/settings" },
                    { label: nav("Integrations") },
                ]}
            />

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 space-y-8 min-h-[300px]">
                <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 px-6 pt-5">
                    <p className="text-sm text-gray-500 max-w-lg">
                        {text.intro}
                    </p>
                    <AppButton
                        onClick={() => setOpenAdd(true)}
                        variantStyle="primary"
                        startIcon={<Plus size={16} />}
                        disabled={!canAddMore}
                    >
                        {text.add}
                    </AppButton>
                </section>

                <div className="mx-6 mb-6">
                    <SuperTable<Integration>
                        entityLabel={text.entity}
                        searchPlaceholder={text.searchPlaceholder}
                        tableId="integrations-table"
                        urlKey=""
                        columns={columns}
                        data={integrations}
                        isLoading={isLoading}
                        isError={isError}
                        errorMessage={text.loadFailed}
                        onRetry={() => refetch()}
                        rowActions={[
                            {
                                id: "test",
                                label: connection.test,
                                icon: <Play size={16} />,
                                // The old button disabled every row while any test
                                // was in flight; the reason now says so out loud
                                // instead of hiding in a title attribute.
                                disabled: () =>
                                    testConnectionMutation.isPending
                                        ? connection.running
                                        : false,
                                isLoading: (row) =>
                                    testConnectionMutation.isPending &&
                                    testConnectionMutation.variables === row.id,
                                onClick: (row) => handleTestConnection(row),
                            },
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
                                onClick: (row) => handleDelete(row),
                            },
                        ]}
                        renderEmptyState={() => (
                            <EmptyState
                                icon={Plug}
                                title={text.empty}
                                description={text.emptyDescription}
                                action={canAddMore ? { label: text.add, onClick: () => setOpenAdd(true), icon: <Plus size={16} /> } : undefined}
                            />
                        )}
                        features={{
          urlSync: true,
                            // A handful of providers at most - no search/pagination noise
                            globalFilter: false,
                            columnFilters: false,
                            pagination: false,
                        }}
                    />
                </div>

                <section className="px-6 pb-6">
                    <h3 className="text-xs font-bold uppercase text-gray-400 mb-3">{text.comingSoon}</h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        {COMING_SOON_PROVIDERS.map((provider) => (
                            <div
                                key={provider}
                                className="rounded-lg border border-dashed border-gray-200 px-4 py-3"
                            >
                                <span className="text-sm font-medium text-gray-500">
                                    {providerLabel(provider, text.providers)}
                                </span>
                                <span className="ml-2 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500">
                                    {text.comingSoon}
                                </span>
                            </div>
                        ))}
                    </div>
                </section>
            </div>

            <AddIntegrationModal
                open={openAdd}
                onClose={() => setOpenAdd(false)}
                onSuccess={() => refetch()}
                configuredProviders={configuredProviders}
            />

            <EditIntegrationModal
                open={openEdit}
                onClose={() => setOpenEdit(false)}
                onSuccess={() => refetch()}
                integration={selected}
            />

            <ConfirmationPopup
                isOpen={openDelete}
                onClose={() => setOpenDelete(false)}
                onConfirm={handleConfirmDelete}
                title={text.deleteTitle}
                description={richText(text.deleteDescription, {
                    name: <span className="font-semibold text-gray-900">{selected ? providerLabel(selected.provider, text.providers) : ""}</span>,
                })}
                confirmText={text.deleteTitle}
                cancelText={common.cancel}
                variant="danger"
                isLoading={deleteIntegrationMutation.isPending}
            />

            {openStatus && (
                <ConnectionStatusModal
                    open={openStatus}
                    onClose={() => setOpenStatus(false)}
                    providerName={selected ? providerLabel(selected.provider, text.providers) : ""}
                    integrationId={selected?.id || null}
                />
            )}
        </div>
    );
};
