"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Phone, Sparkles, Building2 } from "lucide-react";
import PageHeader from "@/components/ui/page-header";
import { AppButton } from "@/components/ui/app-button";
import { AppTabs } from "@/components/ui/app-tabs";
import { VerificationBadge } from "@/components/data-intelligence/VerificationBadge";
import { CreditBalancePill } from "@/components/data-intelligence/CreditBalancePill";
import AutomatedSignalsFeed, { AutomatedSignal } from "@/components/data-intelligence/company-profile/AutomatedSignalsFeed";
import { EnrichPersonDialog } from "@/components/data-intelligence/prospecting/EnrichPersonDialog";
import { useAuth } from "@/lib/context/AuthContext";
import { getPersonDetail, getEnrichmentCreditBalance } from "@/lib/api/person-intelligence";
import { PersonDetailResponse } from "@/lib/types/person-intelligence";
import { handleError } from "@/lib/utils/errorHandler";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText } from "@/lib/utils/language";

type TabValue = "overview" | "employment" | "sources";
const TABS: TabValue[] = ["overview", "employment", "sources"];

interface ProspectProfileClientProps {
    personId: string;
}

function formatDate(value: string | null, locale: string, present: string): string {
    if (!value) return present;
    return new Date(value).toLocaleDateString(locale, { year: "numeric", month: "short" });
}

export default function ProspectProfileClient({ personId }: ProspectProfileClientProps) {
    const { getToken } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { t, language, nav } = useT();
    const { profile: text, titleAt, enrichCost } = t.prospecting;
    const locale = dateLocale(language);

    const [person, setPerson] = useState<PersonDetailResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [availableCredits, setAvailableCredits] = useState<number | null>(null);
    const [unlimitedCredits, setUnlimitedCredits] = useState(false);
    const [enrichOpen, setEnrichOpen] = useState(false);

    const tab = (searchParams.get("tab") as TabValue) || "overview";
    const setTab = (value: TabValue) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("tab", value);
        router.replace(`?${params.toString()}`, { scroll: false });
    };

    const fetchPerson = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const token = await getToken();
            const data = await getPersonDetail(token, personId);
            setPerson(data);
        } catch (err: any) {
            setError(handleError(err, "Load Person"));
        } finally {
            setIsLoading(false);
        }
    }, [getToken, personId]);

    const fetchCredit = useCallback(async () => {
        try {
            const token = await getToken();
            const { available, unlimited } = await getEnrichmentCreditBalance(token);
            setAvailableCredits(Math.trunc(parseFloat(available)));
            setUnlimitedCredits(unlimited);
        } catch (err) {
            console.error("Failed to fetch enrichment credit balance:", err);
        }
    }, [getToken]);

    useEffect(() => {
        fetchPerson();
    }, [fetchPerson]);

    useEffect(() => {
        fetchCredit();
    }, [fetchCredit]);

    const employmentSignals = useMemo<AutomatedSignal[]>(() => {
        if (!person) return [];
        return person.employment.map((job) => ({
            id: `${job.organization_id}-${job.start_date ?? "unknown"}`,
            title: job.title
                ? formatText(titleAt, { title: job.title, company: job.organization_name })
                : job.organization_name,
            description: `${formatDate(job.start_date, locale, text.present)} — ${
                job.is_current ? text.present : formatDate(job.end_date, locale, text.present)
            }${job.is_current ? ` · ${text.current}` : ""}`,
            // AutomatedSignalsFeed sorts newest-first by relative time off this
            // field; start_date is the right anchor since a role's own
            // recency (not when we happened to observe it) is what "3 years
            // ago" should describe here.
            detectedAt: job.start_date ?? job.end_date ?? new Date().toISOString(),
        }));
    }, [person, text, titleAt, locale]);

    if (isLoading) {
        return <div className="p-8 text-sm text-gray-500">{text.loading}</div>;
    }

    if (error || !person) {
        return (
            <div className="p-8 text-sm text-rose-600">
                {error ?? text.notFound}
            </div>
        );
    }

    const primaryEmail = person.emails.find((e) => e.is_primary) ?? person.emails[0];
    const primaryPhone = person.phones.find((p) => p.is_primary) ?? person.phones[0];

    return (
        <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
            <PageHeader
                title={person.full_name}
                description={
                    person.title && person.organization_name
                        ? formatText(titleAt, { title: person.title, company: person.organization_name })
                        : person.organization_name || undefined
                }
                breadcrumbs={[
                    { label: nav("Data Intelligence") },
                    { label: nav("Prospecting"), href: "/data-intelligence/prospecting" },
                    { label: person.full_name },
                ]}
                backHref="/data-intelligence/prospecting"
                backLabel={text.back}
                actions={
                    <div className="flex items-center gap-3">
                        <CreditBalancePill available={availableCredits} unlimited={unlimitedCredits} />
                        <AppButton variantStyle="primary" startIcon={<Sparkles size={15} />} onClick={() => setEnrichOpen(true)}>
                            {formatText(enrichCost, { count: 3 })}
                        </AppButton>
                    </div>
                }
            />

            <AppTabs<TabValue>
                value={tab}
                onChange={setTab}
                tabs={TABS.map((value) => ({ value, label: text.tabs[value] }))}
            />

            {tab === "overview" && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 flex flex-col gap-6">
                        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-lg">
                            <h4 className="mb-4 text-xs font-bold uppercase text-gray-400">{text.channels}</h4>
                            {person.emails.length === 0 && person.phones.length === 0 ? (
                                <p className="text-sm text-gray-400">{text.noChannels}</p>
                            ) : (
                                <div className="flex flex-col gap-3 text-sm">
                                    {person.emails.map((e) => (
                                        <div key={e.email} className="flex min-w-0 flex-wrap items-center gap-2">
                                            <a
                                                href={`mailto:${e.email}`}
                                                className="flex min-w-0 items-center gap-1.5 text-gray-600 hover:text-[#5479EE] hover:underline"
                                            >
                                                <Mail size={14} className="shrink-0 text-gray-400" />
                                                <span className="truncate">{e.email}</span>
                                            </a>
                                            <VerificationBadge status={e.verification_status} className="shrink-0" />
                                            {e.is_primary && <span className="text-xs text-gray-400">{text.primary}</span>}
                                        </div>
                                    ))}
                                    {person.phones.map((p) => (
                                        <div key={p.phone} className="flex min-w-0 flex-wrap items-center gap-2">
                                            <a
                                                href={`tel:${p.phone}`}
                                                className="flex min-w-0 items-center gap-1.5 text-gray-600 hover:text-[#5479EE] hover:underline"
                                            >
                                                <Phone size={14} className="shrink-0 text-gray-400" />
                                                <span className="truncate">{p.phone}</span>
                                            </a>
                                            <VerificationBadge
                                                status={p.verification_status}
                                                lineType={p.line_type}
                                                className="shrink-0"
                                            />
                                            {p.is_primary && <span className="text-xs text-gray-400">{text.primary}</span>}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {person.organization_name && (
                            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-lg">
                                <h4 className="mb-4 text-xs font-bold uppercase text-gray-400">{text.employment}</h4>
                                <div className="flex items-center gap-4">
                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 text-gray-500">
                                        <Building2 size={18} />
                                    </div>
                                    <div>
                                        <div className="text-sm font-semibold text-gray-900">{person.organization_name}</div>
                                        <div className="text-xs text-gray-500">{person.title || "—"}</div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-lg h-fit">
                        <h4 className="mb-4 text-xs font-bold uppercase text-gray-400">{text.activity}</h4>
                        {person.last_enrichment ? (
                            <div className="grid grid-cols-2 gap-3">
                                <div className="rounded-lg bg-gray-50 p-3 text-center">
                                    <div className="text-lg font-bold text-gray-900">
                                        {parseFloat(person.last_enrichment.credits_used)}
                                    </div>
                                    <div className="text-[11px] text-gray-500">{text.creditsSpent}</div>
                                </div>
                                <div className="rounded-lg bg-gray-50 p-3 text-center">
                                    <div className="text-lg font-bold text-gray-900">
                                        {new Date(person.last_enrichment.completed_at).toLocaleDateString(locale, {
                                            month: "short",
                                            day: "numeric",
                                        })}
                                    </div>
                                    <div className="text-[11px] text-gray-500">{text.lastEnriched}</div>
                                </div>
                            </div>
                        ) : (
                            <p className="text-sm text-gray-400">{text.neverEnriched}</p>
                        )}
                    </div>
                </div>
            )}

            {tab === "employment" && (
                <div className="max-w-2xl">
                    <AutomatedSignalsFeed signals={employmentSignals} />
                </div>
            )}

            {tab === "sources" && (
                <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="bg-gray-50 text-left text-[11px] font-bold uppercase text-gray-400">
                                <th className="px-6 py-3">{text.columns.field}</th>
                                <th className="px-6 py-3">{text.columns.value}</th>
                                <th className="px-6 py-3">{text.columns.source}</th>
                                <th className="px-6 py-3">{text.columns.confidence}</th>
                                <th className="px-6 py-3">{text.columns.collected}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {person.provenance.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-8 text-center text-gray-400">
                                        {text.noSources}
                                    </td>
                                </tr>
                            ) : (
                                person.provenance.map((row) => (
                                    <tr key={row.field} className="border-t border-gray-100">
                                        <td className="px-6 py-3 font-medium text-gray-900">{row.field}</td>
                                        <td className="max-w-xs truncate px-6 py-3 text-gray-600">{row.value || "—"}</td>
                                        <td className="px-6 py-3 text-gray-500">{row.source || "—"}</td>
                                        <td className="px-6 py-3 text-gray-500">
                                            {row.confidence != null ? row.confidence.toFixed(2) : "—"}
                                        </td>
                                        <td className="px-6 py-3 text-xs text-gray-400">
                                            {row.collected_at ? new Date(row.collected_at).toLocaleDateString(locale) : "—"}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}

            <EnrichPersonDialog
                open={enrichOpen}
                onClose={() => setEnrichOpen(false)}
                person={{
                    full_name: person.full_name,
                    title: person.title,
                    company_name: person.organization_name,
                    company_domain: person.organization_domain,
                    linkedin_url: person.linkedin_url,
                }}
                availableCredits={availableCredits}
                unlimitedCredits={unlimitedCredits}
                onQueued={() => {
                    fetchCredit();
                }}
            />
        </div>
    );
}
