"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, RefreshCw } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { EmptyState } from "@/components/ui/empty-state";
import { useActivationChecklist } from "@/lib/hooks/useIndustryBlueprints";
import { useContentGaps } from "@/lib/hooks/useBotPlayground";
import { useKbPermissions } from "@/lib/hooks/useKnowledge";
import { usePermission } from "@/lib/hooks/usePermission";
import KbPlaceholderFillForm from "@/components/knowledge/KbPlaceholderFillForm";
import type { ChecklistItem, ChecklistKind } from "@/lib/types/IndustryBlueprint";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText, pluralText } from "@/lib/utils/language";
import { richText } from "@/lib/utils/richText";
import { canSkipKbFill, kbGapSignature, offersKbFill } from "./kbFillOffer";

const KB_FILL_SKIPPED_KEY = "setup-cepat:kb-fill-skipped";

const readSkipped = () => {
    try {
        return window.localStorage.getItem(KB_FILL_SKIPPED_KEY);
    } catch {
        return null;
    }
};

/** Where a tenant actually goes to switch each thing on. A checklist that only
 *  names the problem makes someone hunt for the screen; naming the screen is
 *  most of the value. The names are in the dictionary, by kind. */
const DESTINATION: Record<ChecklistKind, string> = {
    ticket_sla_policy: "/settings/support/sla",
    conversation_sla_policy: "/settings/support/conversation-sla",
    ticket_automation_rule: "/settings/support/automation",
    flow: "/support/flows",
    conversation_queue: "/settings/support/routing",
    automation_mode: "/settings/web-widget",
    // The article LIST lives at /knowledge-base itself. There is no
    // articles/page.tsx - that path only holds [id] and new - so
    // /knowledge-base/articles is a 404.
    kb_article: "/knowledge-base",
};

export default function ActivationChecklist() {
    return (
        <div className="flex flex-col gap-4">
            <KbFillSection />
            <ChecklistItems />
        </div>
    );
}

/** The blueprint's KB packs land with their own {{VARIABLES}} unfilled - the
 *  company-data step only asks the blueprint's. An install lands on this tab,
 *  so the gaps are offered here, for as long as any are left - unless skipped
 *  while they all sit in drafts, which cannot be published with a gap anyway. */
function KbFillSection() {
    const { t, nav } = useT();
    const text = t.quickSetup.checklist.fill;
    const { can } = usePermission();
    const { canWrite } = useKbPermissions();
    const canListGaps = can("omnichannel:setup");
    const { data: gaps } = useContentGaps(canListGaps && canWrite);
    const [skipped, setSkipped] = useState<string | null>(readSkipped);
    const gapCount = gaps?.variables.length ?? 0;
    if (!gaps || !offersKbFill({ canListGaps, canEditArticles: canWrite, gapCount })) return null;

    const signature = kbGapSignature(gaps);
    if (skipped === signature) return null;
    const skippable = canSkipKbFill(gaps);

    const skip = () => {
        try {
            window.localStorage.setItem(KB_FILL_SKIPPED_KEY, signature);
        } catch {
            // Storage blocked: the skip still holds until the page reloads.
        }
        setSkipped(signature);
        notify.info(text.skipped, { description: text.skippedDescription });
    };

    return (
        <section className="flex flex-col gap-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-sm font-medium">
                    {formatText(text.title, { count: gapCount })}
                </h3>
                <div className="flex flex-col items-end gap-1">
                    <AppButton variantStyle="outline" color="gray" onClick={skip} disabled={!skippable}>
                        {text.skip}
                    </AppButton>
                    {!skippable && (
                        <p className="max-w-xs text-right text-xs text-muted-foreground">
                            {text.cannotSkip}
                        </p>
                    )}
                </div>
            </div>
            <KbPlaceholderFillForm
                intro={richText(text.intro, {
                    mark: <code className="rounded bg-muted px-1">{"{{ALAMAT_PUSAT}}"}</code>,
                    draft: <strong>Draft</strong>,
                    link: (
                        <Link href="/knowledge-base" className="text-primary underline">
                            {nav("Knowledge Base")}
                        </Link>
                    ),
                })}
            />
        </section>
    );
}

function ChecklistItems() {
    const { data, isLoading, isError, refetch, isFetching } = useActivationChecklist();
    const { t, language } = useT();
    const text = t.quickSetup.checklist;
    const checklist = data?.data;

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

    if (!checklist || checklist.pending === 0) {
        return (
            <EmptyState
                icon={CheckCircle2}
                title={text.emptyTitle}
                description={text.emptyDescription}
            />
        );
    }

    const grouped = checklist.items.reduce<Record<string, ChecklistItem[]>>(
        (acc, item) => {
            (acc[item.kind] ||= []).push(item);
            return acc;
        },
        {}
    );

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="rounded-lg border-l-4 border-l-sky-500 bg-sky-50 p-3 text-sm dark:bg-sky-950/30">
                    <p className="font-medium">{pluralText(text.pending, checklist.pending, dateLocale(language))}</p>
                    <p className="mt-0.5 text-muted-foreground">
                        {richText(text.pendingNote, { already: <em>{text.pendingAlready}</em> })}
                    </p>
                </div>
                <AppButton variantStyle="outline" onClick={() => refetch()} disabled={isFetching}>
                    <RefreshCw className={`mr-1.5 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
                    {t.quickSetup.reload}
                </AppButton>
            </div>

            {Object.entries(grouped).map(([kind, items]) => {
                const href = DESTINATION[kind as ChecklistKind];
                return (
                    <section key={kind} className="rounded-lg border">
                        <header className="flex items-center justify-between border-b bg-muted/40 px-4 py-2.5">
                            <h3 className="text-sm font-medium">
                                {/* An aggregated kind (kb_article) is ONE row standing
                                    for many, so items.length would read "(1)" next to a
                                    row that says "32 artikel". Prefer the real total. */}
                                {text.destinations[kind as ChecklistKind] || kind} (
                                {items.reduce((sum, i) => sum + (i.count ?? 1), 0)})
                            </h3>
                            {href && (
                                <Link
                                    href={href}
                                    className="flex items-center gap-1 text-xs text-primary hover:underline"
                                >
                                    {text.open}
                                    <ExternalLink className="h-3 w-3" />
                                </Link>
                            )}
                        </header>
                        <ul className="divide-y">
                            {items.map((item) => (
                                <li
                                    key={item.id}
                                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm"
                                >
                                    <span className="font-medium">{item.name || item.id}</span>
                                    <span className="text-xs text-muted-foreground">
                                        {item.action}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                );
            })}

            <p className="text-xs text-muted-foreground">
                {text.footer}
            </p>
        </div>
    );
}
