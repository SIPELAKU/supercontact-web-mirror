"use client";

// components/admin/catalog-settings/CustomerSegmentDetail.tsx
//
// One segment (Phase 3, spec I2): the `PriceListDetail.tsx` shell - a header
// card of chips, an `AppTabs` switch, an edit dialog - carrying the criteria
// builder.
//
// The two facts this screen has to STATE rather than assume the reader knows,
// because both are counter-intuitive and both are settled spec decisions:
//
//   A11  a quotation stores the highest-priority MATCHING segment. That is not
//        necessarily the segment whose price list won the line: the top segment
//        may carry no assignment while the second one prices it. The explainer
//        on the quotation names the PRICING segment separately.
//   A14  `{"all": []}` matches NOBODY. A segment with no clause is inert, not
//        universal - which is what makes a half-built segment safe.
//
// Saving criteria is `serializeSegmentClauses`, which returns null when no
// clause is complete; the screen then REFUSES the save rather than writing an
// empty criteria that would silently make the segment inert.

import { useEffect, useMemo, useState } from "react";
import { Chip } from "@mui/material";
import { Info, Pencil, Save } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppDialog } from "@/components/ui/app-dialog";
import { AppInput } from "@/components/ui/app-input";
import { AppTabs } from "@/components/ui/app-tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import SegmentCriteriaBuilder from "@/components/admin/catalog-settings/SegmentCriteriaBuilder";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { dateLocale, formatText, pluralText, valueLabel } from "@/lib/utils/language";
import { richText } from "@/lib/utils/richText";
import { extractFieldErrors } from "@/lib/api/catalog-http";
import { useCustomerSegment, useUpdateCustomerSegment } from "@/lib/hooks/useCommercialContext";
import {
    COMMERCIAL_NAME_MAX_LENGTH,
    MAX_SEGMENT_CLAUSES,
} from "@/lib/constants/commercial-context";
import {
    clausesFromCriteria,
    criteriaSignature,
    serializeSegmentClauses,
    type SegmentClauseDraft,
} from "@/lib/utils/segmentCriteria";
import type { CustomerSegmentUpdate } from "@/lib/types/CommercialContext";

type TabValue = "criteria" | "how";

export default function CustomerSegmentDetail({ segmentId }: { segmentId: string }) {
    const { t, language } = useT();
    const segmentText = t.catalogSettings.segments;
    const text = segmentText.detail;
    const how = segmentText.how;
    const common = t.catalogSettings.common;
    const { data: segment, isLoading, isError, refetch } = useCustomerSegment(segmentId);
    const updateMutation = useUpdateCustomerSegment();

    const [tab, setTab] = useState<TabValue>("criteria");
    const [clauses, setClauses] = useState<SegmentClauseDraft[]>([]);
    // A key of `segmentText.criteriaErrors`, or an API message as it came.
    const [criteriaError, setCriteriaError] = useState<string | null>(null);
    const [editOpen, setEditOpen] = useState(false);
    const [draft, setDraft] = useState<{ name: string; priority: string } | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    /** Local problems are kept as marks (keys of `catalogSettings.errors`); an
     *  API message shows as it came. */
    const errorText = (field: string) => valueLabel(t.catalogSettings.errors, fieldErrors[field]) || undefined;

    // Re-seed the builder whenever the server's copy changes; editing works on
    // a deep copy, so the loaded segment is never mutated in place.
    useEffect(() => {
        if (segment) setClauses(clausesFromCriteria(segment.criteria));
    }, [segment]);

    // Both sides go through `criteriaSignature`, never raw `JSON.stringify`:
    // the stored copy comes back from a JSONB column with its keys re-ordered
    // by Postgres, so comparing serialised objects reported "unsaved changes"
    // on every segment the moment it loaded.
    const stored = useMemo(() => criteriaSignature(segment?.criteria), [segment]);
    const pending = useMemo(
        () => criteriaSignature(serializeSegmentClauses(clauses)),
        [clauses]
    );
    const dirty = stored !== pending;

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-16">
                <Spinner />
            </div>
        );
    }

    if (isError || !segment) {
        return (
            <EmptyState
                title={text.notFound}
                description={common.notFoundDescription}
                action={{ label: common.retry, onClick: () => refetch() }}
            />
        );
    }

    const handleSaveCriteria = async () => {
        const criteria = serializeSegmentClauses(clauses);
        if (criteria === null) {
            // Refuse rather than write `{"all": []}`: an empty criteria matches
            // NOBODY, so saving one by accident would silently switch the
            // segment off instead of reporting the incomplete row.
            setCriteriaError(clauses.length === 0 ? "required" : "incomplete");
            return;
        }
        if (criteria.all.length > MAX_SEGMENT_CLAUSES) {
            setCriteriaError("tooMany");
            return;
        }
        setCriteriaError(null);
        try {
            await updateMutation.mutateAsync({ id: segment.id, data: { criteria } });
            notify.success(text.conditionsSaved, {
                description: text.conditionsSavedDescription,
            });
        } catch (error: any) {
            const fe = extractFieldErrors(error);
            setCriteriaError(fe.criteria ?? fe._ ?? error?.message ?? "saveFailed");
            notify.error(segmentText.criteriaErrors.saveFailed, { description: fe.criteria ?? fe._ ?? error?.message });
        }
    };

    const openEditor = () => {
        setDraft({ name: segment.name, priority: String(segment.priority ?? 0) });
        setFieldErrors({});
        setEditOpen(true);
    };

    const handleSaveHeader = async () => {
        if (!draft) return;
        const name = draft.name.trim();
        if (!name) {
            setFieldErrors({ name: "nameRequired" });
            return;
        }
        if (name.length > COMMERCIAL_NAME_MAX_LENGTH) {
            setFieldErrors({ name: "nameTooLong" });
            return;
        }
        const priority = Number(draft.priority) || 0;
        const patch: CustomerSegmentUpdate = {};
        if (name !== segment.name) patch.name = name;
        if (priority !== segment.priority) patch.priority = priority;
        if (Object.keys(patch).length === 0) {
            notify.info(common.noChanges);
            setEditOpen(false);
            return;
        }
        try {
            await updateMutation.mutateAsync({ id: segment.id, data: patch });
            notify.success(segmentText.updated);
            setEditOpen(false);
        } catch (error: any) {
            const fe = extractFieldErrors(error);
            const known = Object.keys(fe).filter((k) => k !== "_");
            if (known.length > 0) setFieldErrors(fe);
            if (known.length === 0 || fe._)
                notify.error(common.saveFailed, { description: fe._ ?? error?.message });
        }
    };

    const clauseCount = segment.criteria?.all?.length ?? 0;

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-gray-900">{segment.name}</h2>
                        <span className="font-mono text-xs text-gray-500">{segment.code}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        <Chip
                            label={segment.status === "active" ? common.active : common.archived}
                            color={segment.status === "active" ? "success" : "default"}
                            size="small"
                        />
                        <Chip label={formatText(common.priorityChip, { priority: segment.priority })} size="small" variant="outlined" />
                        <Chip
                            label={
                                clauseCount === 0
                                    ? text.noConditionsChip
                                    : pluralText(text.conditionsChip, clauseCount, dateLocale(language))
                            }
                            color={clauseCount === 0 ? "warning" : "default"}
                            size="small"
                            variant="outlined"
                        />
                    </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                    <AppButton variantStyle="outline" onClick={openEditor}>
                        <Pencil className="mr-1.5 h-4 w-4" />
                        {common.edit}
                    </AppButton>
                </div>
            </div>

            <AppTabs<TabValue>
                value={tab}
                onChange={setTab}
                tabs={[
                    { value: "criteria", label: segmentText.conditions },
                    { value: "how", label: text.tabHow },
                ]}
            />

            {tab === "criteria" ? (
                <div className="flex flex-col gap-3">
                    <SegmentCriteriaBuilder
                        clauses={clauses}
                        onChange={(next) => {
                            setClauses(next);
                            setCriteriaError(null);
                        }}
                        disabled={updateMutation.isPending}
                    />
                    {criteriaError && (
                        <p className="text-sm text-red-600">
                            {valueLabel(segmentText.criteriaErrors, criteriaError)}
                        </p>
                    )}
                    <div className="flex items-center gap-3">
                        <AppButton
                            onClick={handleSaveCriteria}
                            disabled={!dirty || updateMutation.isPending}
                            isLoading={updateMutation.isPending}
                        >
                            <Save className="mr-1.5 h-4 w-4" />
                            {text.saveConditions}
                        </AppButton>
                        {dirty && <span className="text-xs text-amber-700">{text.unsaved}</span>}
                    </div>
                </div>
            ) : (
                <div className="flex flex-col gap-3 rounded-xl border bg-white p-5 text-sm text-gray-700">
                    <div className="flex items-start gap-2">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                        <p className="font-medium">{how.intro}</p>
                    </div>
                    <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
                        <li>
                            {richText(how.all, {
                                lead: <strong>{how.allLead}</strong>,
                                max: MAX_SEGMENT_CLAUSES,
                            })}
                        </li>
                        <li>{richText(how.priority, { lead: <strong>{how.priorityLead}</strong> })}</li>
                        <li>
                            {richText(how.facts, {
                                tags: <strong>{how.tagsLead}</strong>,
                                status: <strong>{how.statusLead}</strong>,
                            })}
                        </li>
                        <li>{richText(how.region, { lead: <strong>{how.regionLead}</strong> })}</li>
                        <li>{how.saved}</li>
                    </ul>
                </div>
            )}

            <AppDialog
                open={editOpen && !!draft}
                onClose={() => setEditOpen(false)}
                title={text.editTitle}
                description={common.codeLockedAfterCreate}
                maxWidth="sm"
                actions={
                    <>
                        <AppButton variantStyle="outline" onClick={() => setEditOpen(false)}>
                            {common.cancel}
                        </AppButton>
                        <AppButton
                            onClick={handleSaveHeader}
                            disabled={updateMutation.isPending}
                            isLoading={updateMutation.isPending}
                        >
                            {common.save}
                        </AppButton>
                    </>
                }
            >
                {draft && (
                    <div className="flex flex-col gap-3">
                        <div>
                            <label className="mb-1 block text-xs font-medium">{common.name}</label>
                            <AppInput
                                isBgWhite
                                value={draft.name}
                                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                                inputProps={{ maxLength: COMMERCIAL_NAME_MAX_LENGTH }}
                                error={!!fieldErrors.name}
                                helperText={errorText("name")}
                            />
                        </div>
                        <div>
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
                    </div>
                )}
            </AppDialog>
        </div>
    );
}
