"use client";

// Shared bits for the QA review surface (Phase 8D): status pill, score bar,
// pct tone mapping, the score check of both review dialogs, and the
// reviewed-agent picker (reuses the same /tickets/assignable-agents source the
// participants panel uses).

import { useState } from "react";
import { AppAutocomplete } from "@/components/ui/app-autocomplete";
import { useAssignableAgents } from "@/lib/hooks/useTickets";
import { useDebounce } from "@/lib/hooks/useDebounce";
import { cn } from "@/lib/utils";
import { useT } from "@/lib/hooks/useT";
import { notify } from "@/lib/notifications";
import { formatText } from "@/lib/utils/language";
import type { Dictionary } from "@/lib/constants/i18n/en";
import type { QaCriterion, QaReviewStatus } from "@/lib/api/qa";

// Who may do what, as the API checks it (qa.py): reading needs any QA grant,
// writing a review needs review or manage.
export const QA_VIEW_PERMISSIONS = ["support:qa:view", "support:qa:review", "support:qa:manage"];
export const QA_REVIEW_PERMISSIONS = ["support:qa:review", "support:qa:manage"];

// ---------------------------------------------------------------------------
// Score helpers
// ---------------------------------------------------------------------------
export const pct = (score: number, max: number): number =>
    max > 0 ? Math.max(0, Math.min(100, Math.round((score / max) * 100))) : 0;

/** Traffic-light tone for a 0-100 percentage. */
export function pctTone(value: number): { bar: string; badge: string } {
    if (value >= 80) return { bar: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700" };
    if (value >= 50) return { bar: "bg-amber-500", badge: "bg-amber-50 text-amber-700" };
    return { bar: "bg-red-500", badge: "bg-red-50 text-red-700" };
}

export function ScoreBar({ value, className }: { value: number; className?: string }) {
    const tone = pctTone(value);
    return (
        <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-gray-100", className)}>
            <div
                className={cn("h-full rounded-full transition-all", tone.bar)}
                style={{ width: `${value}%` }}
            />
        </div>
    );
}

export function PctBadge({ value }: { value: number }) {
    const tone = pctTone(value);
    return (
        <span
            className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                tone.badge
            )}
        >
            {value}%
        </span>
    );
}

// Labels: qa.statuses.
const STATUS_PILL: Record<QaReviewStatus, string> = {
    draft: "bg-gray-100 text-gray-600",
    published: "bg-emerald-50 text-emerald-700",
};

export function ReviewStatusPill({ status }: { status: QaReviewStatus }) {
    const { t } = useT();
    const known = Object.prototype.hasOwnProperty.call(STATUS_PILL, status) ? status : "draft";
    return (
        <span
            className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold",
                STATUS_PILL[known]
            )}
        >
            {t.qa.statuses[known]}
        </span>
    );
}

// ---------------------------------------------------------------------------
// Scores
// ---------------------------------------------------------------------------
/** The typed scores as numbers, or null after a warning toast. Draft: any
 *  subset of criteria may be scored. Publish (requireAll): all must be. */
export function collectQaScores(
    criteria: QaCriterion[],
    scores: Record<string, string>,
    requireAll: boolean,
    text: Dictionary["qa"]["toasts"],
): Record<string, number> | null {
    const out: Record<string, number> = {};
    for (const c of criteria) {
        const raw = scores[c.key];
        if (raw === undefined || raw === "") {
            if (requireAll) {
                notify.warning(text.validationTitle, {
                    description: formatText(text.scoreAll, { label: c.label }),
                });
                return null;
            }
            continue;
        }
        const value = Number(raw);
        if (!Number.isFinite(value) || value < 0 || value > c.max_points) {
            notify.warning(text.validationTitle, {
                description: formatText(text.outOfRange, { label: c.label, max: c.max_points }),
            });
            return null;
        }
        out[c.key] = value;
    }
    return out;
}

// ---------------------------------------------------------------------------
// Agent picker
// ---------------------------------------------------------------------------
export interface QaAgentOption {
    id: string;
    name: string;
}

interface AutocompleteOption {
    value: string;
    label: string;
}

/** Searchable agent picker backed by /tickets/assignable-agents (same source
 *  the ticket participants panel uses). Controlled by {id, name} | null so a
 *  preselected agent renders its name even before the option list loads. */
export function QaAgentPicker({
    value,
    onChange,
    placeholder,
    disabled,
}: {
    value: QaAgentOption | null;
    onChange: (agent: QaAgentOption | null) => void;
    placeholder?: string;
    disabled?: boolean;
}) {
    const { t } = useT();
    const [query, setQuery] = useState("");
    const search = useDebounce(query, 300);
    const { data: agentData, isFetching } = useAssignableAgents(search);
    const agents: { id: string; fullname: string }[] = agentData?.data || [];

    const options: AutocompleteOption[] = agents.map((a) => ({ value: a.id, label: a.fullname }));
    const currentValue: AutocompleteOption | null = value
        ? options.find((o) => o.value === value.id) || { value: value.id, label: value.name }
        : null;

    return (
        <AppAutocomplete
            isBgWhite
            options={options}
            placeholder={placeholder ?? t.qa.selectAgent}
            value={currentValue}
            onChange={(_e: unknown, newValue: unknown) => {
                const opt = newValue as AutocompleteOption | null;
                onChange(opt ? { id: opt.value, name: opt.label } : null);
            }}
            onInputChange={(_e: unknown, inputValue: string) => setQuery(inputValue)}
            loading={isFetching}
            disabled={disabled}
        />
    );
}
