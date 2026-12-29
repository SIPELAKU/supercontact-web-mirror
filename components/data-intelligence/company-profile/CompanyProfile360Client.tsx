"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { AppTabs } from "@/components/ui/app-tabs";
import PageHeader from "@/components/ui/page-header";
import { AppButton } from "@/components/ui/app-button";
import { CompanyAbout, CompanyDetailStats, CompanyKeyPeopleCard } from "@/components/omnichannel";
import { ConfidenceBadge } from "@/components/data-intelligence/ConfidenceBadge";
import { GoogleAttributionTag } from "@/components/data-intelligence/GoogleAttributionTag";
import AutomatedSignalsFeed, { AutomatedSignal } from "./AutomatedSignalsFeed";
import ContactCard from "./ContactCard";
import CrmCompanyCommercialCard from "@/components/data-intelligence/company-profile/CrmCompanyCommercialCard";
import CrmCompanyCustomFieldsCard from "./CrmCompanyCustomFieldsCard";
import LegalRegistryCard from "./LegalRegistryCard";
import ProvenanceList from "./ProvenanceList";
import OrgChartSection from "./OrgChartSection";
import SocialLookupModal from "./SocialLookupModal";
import SocialPresenceCard, { SOCIAL_PLATFORM_LABELS } from "./SocialPresenceCard";
import WebsiteIntelligenceCard from "./WebsiteIntelligenceCard";
import { SHOW_DATA_INTEL_PREVIEW } from "@/lib/config/featureFlags";
import { fetchCompanyProfile360, ProfileSource } from "@/lib/api/organization";
import {
    crawlCompanyWebsite,
    enrichSocialProfiles,
    getCompanyIntelligenceProfile,
    saveCompanyToCrm,
} from "@/lib/api/company-intelligence";
import { verifyContact, VerificationResultItem } from "@/lib/api/verification";
import { fetchNotifications } from "@/lib/api/notifications";
import {
    CompanyIntelligenceProfileResponse,
    CompanyProfile360,
    SocialLinksValues,
} from "@/lib/types/company-intelligence";
import { useAuth } from "@/lib/context/AuthContext";
import { usePermission } from "@/lib/hooks/usePermission";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText } from "@/lib/utils/language";

interface CompanyProfile360ClientProps {
    id: string;
    source: ProfileSource;
}

type ProfileTab = "overview" | "people-org" | "signals" | "sources";
const VALID_TABS: ProfileTab[] = ["overview", "people-org", "signals", "sources"];

function formatRevenue(revenue: number | null, unknown: string): string {
    if (revenue == null) return unknown;
    return `Rp ${revenue.toLocaleString("id-ID")}`;
}

export default function CompanyProfile360Client({ id, source }: CompanyProfile360ClientProps) {
    const { getToken } = useAuth();
    // Same rule as the Companies list: Save to CRM needs the full "companies"
    // grant, the API refuses it for companies:read.
    const canSaveToCrm = usePermission().can("companies");
    const router = useRouter();
    const searchParams = useSearchParams();
    const { t, language, nav } = useT();
    const text = t.companyDetail;
    const locale = dateLocale(language);
    // A website crawl is followed for up to 100 seconds: its result takes the
    // language of that moment, not of the click.
    const textRef = useRef(text);
    useEffect(() => {
        textRef.current = text;
    }, [text]);
    const [profile, setProfile] = useState<CompanyProfile360 | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    // The API's message ("" when it gave none); null = no error.
    const [error, setError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    // Separate from profile.source==="saved" - flips true the moment a
    // Save to CRM call succeeds this session, so the button doesn't just
    // silently vanish with no lasting confirmation (which used to make an
    // accidental double-save possible).
    const [isSaved, setIsSaved] = useState(false);
    const [isVerifying, setIsVerifying] = useState(false);
    const [isRefreshingSocial, setIsRefreshingSocial] = useState(false);
    const [isCrawlingWebsite, setIsCrawlingWebsite] = useState(false);
    const crawlPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const [signals, setSignals] = useState<AutomatedSignal[]>([]);
    const [isLoadingSignals, setIsLoadingSignals] = useState(false);
    const [isSocialModalOpen, setIsSocialModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<ProfileTab>(() => {
        const requested = searchParams.get("tab") as ProfileTab | null;
        // Honors the redirect from the retired standalone org-chart route
        // (?tab=people-org) and makes every tab independently deep-linkable.
        return requested && VALID_TABS.includes(requested) ? requested : "overview";
    });

    const loadProfile = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const token = await getToken();
            const data = await fetchCompanyProfile360(token, id, source);
            setProfile(data);
            setIsSaved(data.source === "saved");
        } catch (err: any) {
            console.error("Failed to load company profile:", err);
            setError(err?.message || "");
        } finally {
            setIsLoading(false);
        }
    }, [id, source, getToken]);

    useEffect(() => {
        loadProfile();
    }, [loadProfile]);

    useEffect(() => {
        return () => {
            if (crawlPollRef.current) clearInterval(crawlPollRef.current);
        };
    }, []);

    // Signals are keyed by the shared Organization id (see SignalEngineService),
    // which only exists once a cache row/CrmCompany has been resolved to one -
    // discovery-only search results with no organizationId simply show no
    // signals yet, which is correct (nothing has been recrawled for them).
    useEffect(() => {
        const organizationId = profile?.organizationId;
        if (!organizationId) {
            setSignals([]);
            return;
        }
        let cancelled = false;
        (async () => {
            setIsLoadingSignals(true);
            try {
                const token = await getToken();
                const res = await fetchNotifications(token, {
                    entityType: "organization",
                    entityId: organizationId,
                    limit: 50,
                });
                if (cancelled) return;
                setSignals(
                    res.data.map((n) => ({
                        id: n.id,
                        title: n.title,
                        description: n.description,
                        detectedAt: n.created_at,
                    }))
                );
            } catch (err) {
                console.error("Failed to load signals:", err);
                if (!cancelled) setSignals([]);
            } finally {
                if (!cancelled) setIsLoadingSignals(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [profile?.organizationId, getToken]);

    const handleSaveToCrm = async () => {
        if (!profile?.cacheId) return;
        setIsSaving(true);
        try {
            const token = await getToken();
            await saveCompanyToCrm(token, profile.cacheId);
            notify.success(t.companies.discover.saved);
            setIsSaved(true);
        } catch (err: any) {
            console.error("Failed to save to CRM:", err);
            notify.error(err?.message || t.companies.discover.saveFailed);
        } finally {
            setIsSaving(false);
        }
    };

    const handleVerifyContacts = async () => {
        if (!profile) return;
        // Verify the record this page actually displays and reloads from.
        // Saved profiles render the CrmCompany row (fromSaved reads
        // crm_companies.email/email_verification_status and hard-nulls the
        // phone trio), so the verify must write to that same row - targeting
        // the linked cache instead would (a) lose the badge on reload,
        // (b) attest the cache's email which can differ from the displayed
        // CRM email, and (c) invisibly bill a phone verification the card
        // never shows. Explicit kinds:["email"] matches the rendered rows.
        // Search profiles display the cache row itself, so the cache target
        // (default kinds = its non-empty email+phone) stays correct there.
        const target =
            profile.source === "saved" && profile.crmCompanyId
                ? {
                      target_type: "crm_company" as const,
                      target_id: profile.crmCompanyId,
                      kinds: ["email" as const],
                  }
                : profile.cacheId
                  ? { target_type: "cache" as const, target_id: profile.cacheId }
                  : null;
        if (!target) return;
        setIsVerifying(true);
        try {
            const token = await getToken();
            const { results } = await verifyContact(token, target);
            // Email "unknown & !cached" means no delivery evidence exists yet -
            // keep the record Unverified (don't write "unknown") and inform, not
            // congratulate. Real statuses (incl. cached email) still apply.
            const isEmailNoEvidence = (result: VerificationResultItem) =>
                result.kind === "email" && result.status === "unknown" && !result.cached;
            const realResults = results.filter((result) => !isEmailNoEvidence(result));
            setProfile((prev) => {
                if (!prev) return prev;
                const updated = { ...prev };
                for (const result of realResults) {
                    if (result.kind === "email") {
                        updated.emailVerificationStatus = result.status;
                        updated.emailVerifiedAt = result.checked_at;
                    } else if (result.kind === "phone") {
                        updated.phoneVerificationStatus = result.status;
                        updated.phoneLineType = result.line_type;
                        updated.phoneVerifiedAt = result.checked_at;
                    }
                }
                return updated;
            });
            if (realResults.length > 0) {
                const { kinds } = t.dataIntelligence.verification;
                notify.success(text.contact.verified, {
                    description: realResults
                        .map((result) => `${result.kind === "email" ? kinds.email : kinds.phone}: ${result.status}`)
                        .join(" · "),
                });
            }
            if (results.some(isEmailNoEvidence)) {
                notify.info(t.dataIntelligence.verification.noEvidence, {
                    description: t.dataIntelligence.verification.noEvidenceDescription,
                });
            }
        } catch (err: any) {
            console.error("Failed to verify contacts:", err);
            notify.error(err?.message || text.contact.verifyFailed);
        } finally {
            setIsVerifying(false);
        }
    };

    const handleRefreshSocial = async () => {
        // The enricher only works against a cache row - saved companies whose
        // cache link is severed never render the button (canRefresh=false).
        if (!profile?.cacheId) return;
        setIsRefreshingSocial(true);
        try {
            const token = await getToken();
            const { results } = await enrichSocialProfiles(token, profile.cacheId);
            const checkedAt = new Date().toISOString();
            const okResults = results.filter((result) => result.status === "ok");
            const failedResults = results.filter((result) => result.status === "failed");
            const notConfigured = results.filter((result) => result.status === "not_configured");
            const label = (platform: string) => SOCIAL_PLATFORM_LABELS[platform] ?? platform;
            // Merge fresh metrics into profile state rather than refetching:
            // the API persisted the same numbers under raw_data.social_profiles,
            // but the saved-path detail response carries no raw_data, so a
            // reload there would blank the metrics we just fetched. (A Threads
            // URL confirmed server-side from the IG handle surfaces on the
            // next full profile load - its metrics row shows immediately.)
            if (okResults.length > 0) {
                setProfile((prev) => {
                    if (!prev) return prev;
                    const merged = { ...(prev.socialProfiles ?? {}) };
                    for (const result of okResults) {
                        merged[result.platform] = {
                            ...merged[result.platform],
                            followers: result.followers ?? undefined,
                            verified: result.verified,
                            checked_at: checkedAt,
                        };
                    }
                    return { ...prev, socialProfiles: merged };
                });
                notify.success(text.social.refreshed, {
                    description: [
                        ...okResults.map((result) =>
                            result.followers != null
                                ? `${label(result.platform)}: ${formatText(text.social.followers, { count: result.followers.toLocaleString(locale) })}`
                                : `${label(result.platform)}: ${text.social.updated}`
                        ),
                        ...failedResults.map((result) => `${label(result.platform)}: ${text.social.failed}`),
                    ].join(" · "),
                });
            } else if (failedResults.length > 0) {
                notify.error(text.social.refreshFailed, {
                    description: formatText(text.social.couldNotRefresh, {
                        platforms: failedResults.map((result) => label(result.platform)).join(", "),
                    }),
                });
            } else if (notConfigured.length === 0) {
                notify.info(text.social.nothing, { description: text.social.nothingDescription });
            }
            if (notConfigured.length > 0) {
                notify.info(text.social.notConfigured, {
                    description: formatText(text.social.notConfiguredDescription, {
                        platforms: notConfigured.map((result) => label(result.platform)).join(", "),
                    }),
                });
            }
        } catch (err: any) {
            console.error("Failed to refresh social data:", err);
            notify.error(err?.message || text.social.refreshError);
        } finally {
            setIsRefreshingSocial(false);
        }
    };

    // Search Assist paste-back succeeded - the PATCH response carries all six
    // canonical stored links, so sync them wholesale into profile state (no
    // refetch: the saved-path reload would blank in-state social metrics).
    const handleSocialLinksSaved = (values: SocialLinksValues) => {
        setProfile((prev) =>
            prev
                ? {
                      ...prev,
                      instagramUrl: values.instagram_url,
                      facebookUrl: values.facebook_url,
                      linkedinUrl: values.linkedin_url,
                      tiktokUrl: values.tiktok_url,
                      xUrl: values.x_url,
                      threadsUrl: values.threads_url,
                  }
                : prev
        );
    };

    // Crawl runs asynchronously server-side (a Celery job, not this request) -
    // the POST returns immediately with status "queued" (or "completed" with
    // no new crawl if a result from the last 24h is still fresh). While
    // queued, poll the raw profile endpoint (which carries raw_data, unlike
    // the saved-path detail response) until it settles, merging the result
    // into local state rather than a full reload - same reasoning as
    // handleRefreshSocial's in-state merge.
    const handleCrawlWebsite = async () => {
        if (!profile?.cacheId) return;
        setIsCrawlingWebsite(true);
        try {
            const token = await getToken();
            const result = await crawlCompanyWebsite(token, profile.cacheId);
            const status = (result.raw_data as any)?.website_crawl?.status;
            if (status !== "queued") {
                // Already fresh (< 24h) or something unexpected - reflect
                // whatever came back immediately, no polling needed.
                applyCrawlResult(result);
                setIsCrawlingWebsite(false);
                return;
            }

            let attempts = 0;
            const maxAttempts = 20; // ~100s at 5s intervals - generous above
            // the engine's typical runtime; the job keeps running server-side
            // even if this stops, so leaving/returning to the page still
            // shows the final result via a fresh load.
            crawlPollRef.current = setInterval(async () => {
                attempts += 1;
                try {
                    const cacheId = profile.cacheId;
                    if (!cacheId) return;
                    const polled = await getCompanyIntelligenceProfile(token, cacheId);
                    const polledStatus = (polled.raw_data as any)?.website_crawl?.status;
                    if (polledStatus === "queued" && attempts < maxAttempts) return;
                    if (crawlPollRef.current) clearInterval(crawlPollRef.current);
                    crawlPollRef.current = null;
                    setIsCrawlingWebsite(false);
                    applyCrawlResult(polled);
                    const website = textRef.current.website;
                    if (polledStatus === "completed") {
                        const signals = (polled.raw_data as any)?.website_crawl?.technology_signals ?? [];
                        notify.success(website.done, {
                            description:
                                signals.length > 0
                                    ? formatText(website.detected, { signals: signals.join(", ") })
                                    : website.noNewSignals,
                        });
                    } else if (polledStatus === "failed") {
                        notify.error(website.failed, {
                            description: (polled.raw_data as any)?.website_crawl?.error ?? undefined,
                        });
                    } else {
                        notify.info(website.slow, { description: website.slowDescription });
                    }
                } catch (err: any) {
                    if (crawlPollRef.current) clearInterval(crawlPollRef.current);
                    crawlPollRef.current = null;
                    setIsCrawlingWebsite(false);
                    console.error("Failed to poll crawl status:", err);
                }
            }, 5000);
        } catch (err: any) {
            console.error("Failed to start website crawl:", err);
            notify.error(err?.message || text.website.startFailed);
            setIsCrawlingWebsite(false);
        }
    };

    // Merges a raw (snake_case) CompanyIntelligenceProfileResponse's
    // crawl-relevant fields into profile state: the filled contact columns
    // themselves, plus the mapped websiteCrawl summary the card reads.
    const applyCrawlResult = (result: CompanyIntelligenceProfileResponse) => {
        const rawWebsiteCrawl = result.raw_data?.website_crawl;
        setProfile((prev) => {
            if (!prev) return prev;
            return {
                ...prev,
                email: prev.email ?? result.email ?? null,
                phone: prev.phone ?? result.phone ?? null,
                instagramUrl: prev.instagramUrl ?? result.instagram_url ?? null,
                facebookUrl: prev.facebookUrl ?? result.facebook_url ?? null,
                linkedinUrl: prev.linkedinUrl ?? result.linkedin_url ?? null,
                tiktokUrl: prev.tiktokUrl ?? result.tiktok_url ?? null,
                xUrl: prev.xUrl ?? result.x_url ?? null,
                threadsUrl: prev.threadsUrl ?? result.threads_url ?? null,
                whatsappNumber: prev.whatsappNumber ?? result.whatsapp_number ?? null,
                websiteCrawl: rawWebsiteCrawl
                    ? {
                          status: rawWebsiteCrawl.status,
                          requestedAt: rawWebsiteCrawl.requested_at ?? null,
                          crawledAt: rawWebsiteCrawl.crawled_at ?? null,
                          failedAt: rawWebsiteCrawl.failed_at ?? null,
                          pagesCrawled: rawWebsiteCrawl.pages_crawled ?? null,
                          fieldsFilled: rawWebsiteCrawl.fields_filled ?? [],
                          technologySignals: rawWebsiteCrawl.technology_signals ?? [],
                          error: rawWebsiteCrawl.error ?? null,
                      }
                    : prev.websiteCrawl,
            };
        });
    };

    const handleTabChange = (tab: ProfileTab) => {
        setActiveTab(tab);
        router.replace(`/data-intelligence/company/${id}?source=${source}&tab=${tab}`, { scroll: false });
    };

    if (isLoading) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center">
                <div className="text-gray-600">{text.loading}</div>
            </div>
        );
    }

    if (error !== null || !profile) {
        return (
            <div className="flex min-h-[50vh] items-center justify-center">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900">{error === null ? text.notFound : error || text.loadFailed}</h1>
                    <p className="mt-2 text-gray-600">
                        {error === null ? text.notFoundDescription : text.tryAgain}
                    </p>
                    <AppButton
                        variantStyle="primary"
                        onClick={() => router.push("/data-intelligence/companies?tab=discover")}
                        className="mt-4"
                    >
                        {text.back}
                    </AppButton>
                </div>
            </div>
        );
    }

    const stats = [
        { title: text.stats.industry, value: profile.industry || text.unknown, subtitle: text.stats.industryHint },
        {
            title: text.stats.employees,
            value: profile.employeeCount != null ? profile.employeeCount : text.unknown,
            subtitle: text.stats.employeesHint,
        },
        { title: text.stats.revenue, value: formatRevenue(profile.revenue, text.unknown), subtitle: text.stats.revenueHint },
        {
            title: text.stats.financialStatus,
            value: profile.financialStatus || text.unknown,
            subtitle: text.stats.financialStatusHint,
        },
    ];

    return (
        <div className="w-full max-w-full mx-auto px-4 sm:px-6 md:px-8 pt-6 space-y-6">
            <PageHeader
                title={profile.name}
                breadcrumbs={[
                    { label: nav("Data Intelligence") },
                    { label: text.search, href: "/data-intelligence/companies?tab=discover" },
                    { label: profile.name },
                ]}
                backHref="/data-intelligence/companies?tab=discover"
                backLabel={text.back}
            />

            <div className="flex flex-wrap items-center gap-3">
                <ConfidenceBadge tier={profile.confidenceTier} />
                <GoogleAttributionTag source={profile.providerSource} />
                <div className="ml-auto flex items-center gap-3">
                    {profile.cacheId && (
                        <AppButton
                            variantStyle="outline"
                            color="gray"
                            onClick={() => setIsSocialModalOpen(true)}
                        >
                            {text.lookup.button}
                        </AppButton>
                    )}
                    {isSaved ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 size={14} />
                            {text.savedToCrm}
                        </span>
                    ) : canSaveToCrm ? (
                        <AppButton variantStyle="primary" onClick={handleSaveToCrm} isLoading={isSaving}>
                            {t.companies.discover.save}
                        </AppButton>
                    ) : null}
                </div>
            </div>

            {profile.cacheId && (
                <SocialLookupModal
                    open={isSocialModalOpen}
                    onClose={() => setIsSocialModalOpen(false)}
                    onSuccess={loadProfile}
                    cacheId={profile.cacheId}
                />
            )}

            <AppTabs<ProfileTab>
                value={activeTab}
                onChange={handleTabChange}
                tabs={VALID_TABS.map((tab) => ({ value: tab, label: text.tabs[tab] }))}
            />

            {activeTab === "overview" && (
                <div className="space-y-6">
                    <CompanyAbout
                        isLoading={false}
                        companyName={profile.name}
                        description={profile.description || text.noDescription}
                        tags={profile.industry ? [profile.industry] : []}
                        yearsFounded={text.unknown}
                        headquarters={profile.location || text.unknown}
                        employees={profile.employeeCount != null ? String(profile.employeeCount) : text.unknown}
                        status={profile.financialStatus || text.unknown}
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <CompanyDetailStats stats={stats} />
                    </div>

                    <ContactCard
                        profile={profile}
                        canVerify={Boolean(profile.cacheId || profile.crmCompanyId)}
                        isVerifying={isVerifying}
                        onVerify={handleVerifyContacts}
                    />

                    <SocialPresenceCard
                        profile={profile}
                        canRefresh={Boolean(profile.cacheId)}
                        isRefreshing={isRefreshingSocial}
                        onRefresh={handleRefreshSocial}
                        cacheId={profile.cacheId ?? null}
                        onLinksSaved={handleSocialLinksSaved}
                    />

                    {/* Unreleased: hidden unless the preview flag is on (featureFlags.ts).
                        The crawl only ever starts from this card's button. */}
                    {SHOW_DATA_INTEL_PREVIEW && (
                        <WebsiteIntelligenceCard
                            profile={profile}
                            canCrawl={Boolean(profile.cacheId && profile.domain)}
                            isCrawling={isCrawlingWebsite}
                            onCrawl={handleCrawlWebsite}
                        />
                    )}

                    {profile.social && (
                        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-lg">
                            <h4 className="mb-4 text-xs font-bold uppercase text-gray-400">
                                Facebook / Instagram
                            </h4>
                            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-700">
                                {profile.social.category && <span>{profile.social.category}</span>}
                                {profile.social.follower_count != null && (
                                    <span>
                                        {formatText(text.social.followers, {
                                            count: profile.social.follower_count.toLocaleString(locale),
                                        })}
                                    </span>
                                )}
                                {profile.social.is_verified && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                                        <CheckCircle2 size={12} />
                                        {text.social.verified}
                                    </span>
                                )}
                            </div>
                        </div>
                    )}

                    {profile.subsidiaries.length > 0 && (
                        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-lg">
                            <h4 className="mb-4 text-xs font-bold uppercase text-gray-400">{text.subsidiaries}</h4>
                            <ul className="space-y-3">
                                {profile.subsidiaries.map((subsidiary: any, index: number) => (
                                    <li key={index} className="flex items-center text-sm font-medium text-gray-600">
                                        <span className="mr-3 h-1.5 w-1.5 rounded-full bg-black" />
                                        <span>
                                            {typeof subsidiary === "string"
                                                ? subsidiary
                                                : subsidiary.company || subsidiary.name}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <LegalRegistryCard profile={profile} />

                    {/* The commercial card (Phase 3, spec I5): the only place
                        in the product where a tenant can set NPWP and the
                        address on a saved CRM company - the five values the
                        quotation PDF prints - plus the two reference columns.
                        Mounted under the same saved-profile guard as the
                        custom-fields card below it. */}
                    {profile.source === "saved" && profile.crmCompanyId && (
                        <CrmCompanyCommercialCard
                            crmCompanyId={profile.crmCompanyId}
                            customerTypeName={profile.customerTypeName}
                            regionName={profile.regionName}
                            values={{
                                customerTypeId: profile.customerTypeId,
                                regionId: profile.regionId,
                                npwp: profile.npwp,
                                addressLine: profile.addressLine,
                                kecamatan: profile.kecamatan,
                                kabupaten: profile.kabupaten,
                                postalCode: profile.postalCode,
                            }}
                            onSaved={(next) =>
                                setProfile((prev) =>
                                    prev
                                        ? {
                                              ...prev,
                                              customerTypeId: next.customerTypeId,
                                              regionId: next.regionId,
                                              npwp: next.npwp,
                                              addressLine: next.addressLine,
                                              kecamatan: next.kecamatan,
                                              kabupaten: next.kabupaten,
                                              postalCode: next.postalCode,
                                          }
                                        : prev
                                )
                            }
                        />
                    )}

                    {/* Tenant-defined company attributes live on the CrmCompany
                        row, so only a SAVED profile has them (Phase 1). */}
                    {profile.source === "saved" && profile.crmCompanyId && (
                        <CrmCompanyCustomFieldsCard
                            crmCompanyId={profile.crmCompanyId}
                            values={profile.customFields}
                            onSaved={(customFields) =>
                                setProfile((prev) => (prev ? { ...prev, customFields } : prev))
                            }
                        />
                    )}
                </div>
            )}

            {activeTab === "people-org" && (
                <div className="space-y-6">
                    <CompanyKeyPeopleCard
                        isLoading={false}
                        people={profile.keyPeople.map((person) => ({
                            id: person.id || person.name,
                            name: person.name,
                            title: person.role || "",
                        }))}
                    />
                    <div>
                        <h3 className="mb-4 text-xs font-bold uppercase tracking-wide text-gray-400">
                            {text.orgChart.title}
                        </h3>
                        <p className="mb-4 text-sm text-gray-500">{text.orgChart.description}</p>
                        <OrgChartSection organizationId={profile.organizationId} />
                    </div>
                </div>
            )}

            {activeTab === "signals" && (
                <AutomatedSignalsFeed signals={signals} isLoading={isLoadingSignals} />
            )}

            {activeTab === "sources" && <ProvenanceList fieldProvenance={profile.fieldProvenance} />}
        </div>
    );
}
