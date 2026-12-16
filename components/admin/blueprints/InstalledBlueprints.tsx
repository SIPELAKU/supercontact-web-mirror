"use client";

import { History, RefreshCw } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { EmptyState } from "@/components/ui/empty-state";
import { useInstalledBlueprints } from "@/lib/hooks/useIndustryBlueprints";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText } from "@/lib/utils/language";

export default function InstalledBlueprints() {
    const { data, isLoading, isError, refetch, isFetching } = useInstalledBlueprints();
    const { t, language } = useT();
    const text = t.quickSetup.history;
    const installs = data?.data || [];

    if (isLoading) {
        return <div className="py-10 text-center text-sm text-muted-foreground">{text.loading}</div>;
    }
    if (isError) {
        return (
            <EmptyState
                title={text.loadFailed}
                description={t.quickSetup.reloadHint}
                action={{ label: t.quickSetup.tryAgain, onClick: () => refetch() }}
            />
        );
    }
    if (installs.length === 0) {
        return (
            <EmptyState
                icon={History}
                title={text.emptyTitle}
                description={text.emptyDescription}
            />
        );
    }

    return (
        <div className="flex flex-col gap-3">
            <div className="flex justify-end">
                <AppButton variantStyle="outline" onClick={() => refetch()} disabled={isFetching}>
                    <RefreshCw className={`mr-1.5 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
                    {t.quickSetup.reload}
                </AppButton>
            </div>
            <div className="overflow-x-auto rounded-lg border">
                <table className="w-full min-w-[640px] text-sm">
                    <thead className="bg-muted/50 text-left">
                        <tr>
                            <th className="px-3 py-2 font-medium">{text.columns.blueprint}</th>
                            <th className="px-3 py-2 font-medium">{text.columns.installed}</th>
                            <th className="px-3 py-2 font-medium">{text.columns.modules}</th>
                            <th className="px-3 py-2 font-medium">{text.columns.result}</th>
                        </tr>
                    </thead>
                    <tbody>
                        {installs.map((row) => (
                            <tr key={row.id} className="border-t align-top">
                                <td className="px-3 py-2">
                                    <div className="font-medium">{row.name}</div>
                                    <div className="text-xs text-muted-foreground">
                                        {formatText(text.version, { version: row.installed_version })}
                                        {row.update_available && (
                                            <span className="ml-2 rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-sky-900">
                                                {formatText(text.updateAvailable, { version: row.current_version ?? "" })}
                                            </span>
                                        )}
                                    </div>
                                </td>
                                <td className="px-3 py-2 text-muted-foreground">
                                    {new Date(row.installed_at).toLocaleString(dateLocale(language))}
                                </td>
                                <td className="px-3 py-2 text-xs text-muted-foreground">
                                    {row.modules ? formatText(text.modulesChosen, { count: row.modules.length }) : text.allModules}
                                </td>
                                <td className="px-3 py-2 text-xs text-muted-foreground">
                                    {row.totals
                                        ? formatText(text.result, { created: row.totals.created, skipped: row.totals.skipped })
                                        : "—"}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <p className="text-xs text-muted-foreground">
                {text.footer}
            </p>
        </div>
    );
}
