"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { CircularProgress } from "@mui/material";
import { Layers, PlugZap, RefreshCw } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import { AppButton } from "@/components/ui/app-button";
import { EmptyState } from "@/components/ui/empty-state";
import { useAuth } from "@/lib/context/AuthContext";
import { getSourcesStatus } from "@/lib/api/company-intelligence";
import { SourcesStatusResponse } from "@/lib/types/company-intelligence";
import { sourceGroup } from "@/lib/data/source-groups";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, valueLabel } from "@/lib/utils/language";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";
import type { Language } from "@/lib/constants/i18n";

const formatDate = (value: string | null, language: Language) =>
    value ? format(new Date(value), "dd MMM yyyy, HH:mm", { locale: dateFnsLocale(language) }) : "-";

// Read-only status board for everything that feeds the intelligence cache:
// which provider clients are configured (booleans only - the API never sends
// key material), what the cache holds per source, and when the registry
// loader CLIs last completed.
export default function DataSourcesClient() {
    const { getToken } = useAuth();
    const { t, language, nav } = useT();
    const text = t.dataSources;
    const { sources } = t.dataIntelligence;
    const locale = dateLocale(language);

    const [status, setStatus] = useState<SourcesStatusResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    // The API's message ("" when it gave none); null = no error.
    const [error, setError] = useState<string | null>(null);

    const fetchStatus = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const token = await getToken();
            setStatus(await getSourcesStatus(token));
        } catch (err: any) {
            setError(err.message || "");
        } finally {
            setIsLoading(false);
        }
    }, [getToken]);

    useEffect(() => {
        fetchStatus();
    }, [fetchStatus]);

    return (
        <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
            <PageHeader
                title={nav("Data Sources")}
                breadcrumbs={[{ label: nav("Data Intelligence") }, { label: nav("Data Sources") }]}
                actions={
                    <AppButton
                        variantStyle="outline"
                        onClick={fetchStatus}
                        startIcon={<RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />}
                    >
                        {text.refresh}
                    </AppButton>
                }
            />

            {isLoading && !status ? (
                <div className="flex justify-center rounded-2xl border border-gray-200 bg-white py-20 shadow-sm">
                    <CircularProgress size={28} />
                </div>
            ) : error !== null && !status ? (
                <div className="rounded-2xl border border-gray-200 bg-white py-10 shadow-sm">
                    <EmptyState
                        icon={PlugZap}
                        title={text.errorTitle}
                        description={error || text.loadFailed}
                        action={{ label: text.retry, onClick: fetchStatus, icon: <RefreshCw size={16} /> }}
                    />
                </div>
            ) : status ? (
                <>
                    {/* Providers */}
                    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                        <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">{text.providers}</h2>
                        <p className="mt-1 max-w-2xl text-sm text-gray-500">{text.providersHint}</p>
                        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {status.providers.map((provider) => (
                                <div
                                    key={provider.key}
                                    className="flex items-start gap-3 rounded-xl border border-gray-100 bg-gray-50/50 p-4"
                                >
                                    <span
                                        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                                            provider.configured ? "bg-green-500" : "bg-gray-300"
                                        }`}
                                        title={provider.configured ? text.configured : text.notConfigured}
                                    />
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-medium text-gray-900">{provider.label}</span>
                                            {/* Data-driven: Fase E adds kind:"enricher"
                                                rows and they must render without a
                                                web change. */}
                                            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium capitalize text-gray-500">
                                                {provider.kind}
                                            </span>
                                        </div>
                                        <p className="mt-0.5 text-xs text-gray-500">
                                            {provider.detail ||
                                                (provider.configured ? text.configured : text.notConfigured)}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Cache coverage */}
                    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                                <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">
                                    {text.cache}
                                </h2>
                                <p className="mt-1 max-w-2xl text-sm text-gray-500">{text.cacheHint}</p>
                            </div>
                            <div className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50/50 px-4 py-3">
                                <Layers size={18} className="text-[#5479EE]" />
                                <div>
                                    <div className="text-lg font-bold leading-tight text-gray-900">
                                        {status.kbli_map_count.toLocaleString(locale)}
                                    </div>
                                    <div className="text-xs text-gray-500">{text.kbli}</div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 overflow-x-auto rounded-lg border border-gray-100">
                            <table className="w-full text-sm">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th className="p-3 text-left font-medium text-gray-700">{text.columns.source}</th>
                                        <th className="p-3 text-right font-medium text-gray-700">{text.columns.companies}</th>
                                        <th className="p-3 text-right font-medium text-gray-700">{text.columns.lastAdded}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {status.cache_by_source.length === 0 ? (
                                        <tr>
                                            <td colSpan={3} className="p-6 text-center text-gray-400">
                                                {text.cacheEmpty}
                                            </td>
                                        </tr>
                                    ) : (
                                        status.cache_by_source.map((row, idx) => {
                                            const group = sourceGroup(row.source);
                                            const Icon = group.icon;
                                            const label = valueLabel(sources, group.label);
                                            return (
                                                <tr
                                                    key={row.source || "legacy"}
                                                    className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}
                                                >
                                                    <td className="p-3">
                                                        <span
                                                            className="inline-flex items-center gap-1.5 text-gray-700"
                                                            title={row.source || label}
                                                        >
                                                            <Icon size={14} className="shrink-0 text-gray-400" />
                                                            {label}
                                                            <span className="text-xs text-gray-400">
                                                                {row.source || text.none}
                                                            </span>
                                                        </span>
                                                    </td>
                                                    <td className="p-3 text-right font-medium text-gray-900">
                                                        {row.count.toLocaleString(locale)}
                                                    </td>
                                                    <td className="p-3 text-right text-gray-600">
                                                        {formatDate(row.last_created_at, language)}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    {/* Registry loader runs */}
                    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                        <h2 className="text-sm font-bold uppercase tracking-wide text-gray-400">
                            {text.loaders}
                        </h2>
                        <p className="mt-1 max-w-2xl text-sm text-gray-500">{text.loadersHint}</p>

                        {status.loader_last_runs.length === 0 ? (
                            <p className="mt-4 text-sm text-gray-400">{text.loadersEmpty}</p>
                        ) : (
                            <div className="mt-4 overflow-x-auto rounded-lg border border-gray-100">
                                <table className="w-full text-sm">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="p-3 text-left font-medium text-gray-700">{text.columns.registry}</th>
                                            <th className="p-3 text-right font-medium text-gray-700">{text.columns.lastCompleted}</th>
                                            <th className="p-3 text-right font-medium text-gray-700">{text.columns.rowsCreated}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {status.loader_last_runs.map((run, idx) => {
                                            const group = sourceGroup(run.source);
                                            const Icon = group.icon;
                                            return (
                                                <tr
                                                    key={run.source}
                                                    className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}
                                                >
                                                    <td className="p-3">
                                                        <span
                                                            className="inline-flex items-center gap-1.5 text-gray-700"
                                                            title={run.source}
                                                        >
                                                            <Icon size={14} className="shrink-0 text-gray-400" />
                                                            {valueLabel(sources, group.label)}
                                                        </span>
                                                    </td>
                                                    <td className="p-3 text-right text-gray-600">
                                                        {formatDate(run.last_completed_at, language)}
                                                    </td>
                                                    <td className="p-3 text-right font-medium text-gray-900">
                                                        {run.last_job_created_rows?.toLocaleString(locale) ?? "-"}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </>
            ) : null}
        </div>
    );
}
