"use client";

import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { AppTextarea } from "@/components/ui/app-textarea";
import { notify } from "@/lib/notifications";
import { useCreateQaReview, useQaScorecards } from "@/lib/hooks/useQa";
import type { QaCriterion, QaScorecard, QaSubjectItem, QaSubjectType } from "@/lib/api/qa";
import { useT } from "@/lib/hooks/useT";
import { QaAgentPicker, ScoreBar, collectQaScores, pct, type QaAgentOption } from "./qaShared";
import { QaSubjectPicker } from "./QaSubjectPicker";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Labels: qa.subjectTypes.
const SUBJECT_TYPES: QaSubjectType[] = ["ticket", "conversation"];

export interface QaReviewFormDialogProps {
    isOpen: boolean;
    onClose: () => void;
    /** Prefill for launch points (ticket detail / workspace conversation). */
    defaultSubjectType?: QaSubjectType;
    defaultSubjectId?: string;
    /** When true, the subject fields are fixed (launch points). */
    lockSubject?: boolean;
    /** Prefill for the reviewed-agent picker (e.g. the ticket's assignee). */
    defaultAgent?: QaAgentOption | null;
}

/** Create-a-QA-review dialog. Pick a scorecard, point it at a ticket or
 *  conversation, optionally pick the reviewed agent (the backend prefills it
 *  from the subject's assignee when left empty), score each criterion, and
 *  save as draft or publish immediately. */
export function QaReviewFormDialog({
    isOpen,
    onClose,
    defaultSubjectType = "ticket",
    defaultSubjectId = "",
    lockSubject = false,
    defaultAgent = null,
}: QaReviewFormDialogProps) {
    // Scorecards only load while the dialog is open, so mounting this from a
    // launch point costs nothing until it's actually used.
    const { data: scorecards = [], isLoading: isLoadingScorecards } = useQaScorecards(isOpen);
    const createMutation = useCreateQaReview();
    const { t } = useT();
    const text = t.qa.form;
    const toasts = t.qa.toasts;

    const [scorecardId, setScorecardId] = useState("");
    const [subjectType, setSubjectType] = useState<QaSubjectType>(defaultSubjectType);
    const [subjectId, setSubjectId] = useState(defaultSubjectId);
    // The ticket or conversation picked from the search (not when fixed).
    const [subject, setSubject] = useState<QaSubjectItem | null>(null);
    const [agent, setAgent] = useState<QaAgentOption | null>(defaultAgent);
    const [scores, setScores] = useState<Record<string, string>>({});
    const [comment, setComment] = useState("");

    // Re-seed the prefill each time the dialog opens (a launch point can be
    // reused for different subjects between opens).
    useEffect(() => {
        if (isOpen) {
            setSubjectType(defaultSubjectType);
            setSubjectId(defaultSubjectId);
            setSubject(null);
            setAgent(defaultAgent ?? null);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);

    const activeScorecards = useMemo(
        () => scorecards.filter((s: QaScorecard) => s.is_active),
        [scorecards]
    );
    const selected = activeScorecards.find((s) => s.id === scorecardId) || null;
    const criteria: QaCriterion[] = selected?.criteria || [];

    const maxTotal = criteria.reduce((sum, c) => sum + (Number(c.max_points) || 0), 0);
    const scoredTotal = criteria.reduce((sum, c) => {
        const v = Number(scores[c.key]);
        return sum + (scores[c.key] !== undefined && scores[c.key] !== "" && !Number.isNaN(v) ? v : 0);
    }, 0);

    const resetForm = () => {
        setScorecardId("");
        setSubjectType(defaultSubjectType);
        setSubjectId(defaultSubjectId);
        setSubject(null);
        setAgent(defaultAgent ?? null);
        setScores({});
        setComment("");
    };

    const handleClose = () => {
        resetForm();
        onClose();
    };


    const handleSave = async (status: "draft" | "published") => {
        if (!scorecardId) {
            notify.warning(toasts.validationTitle, { description: toasts.pickScorecard });
            return;
        }
        const trimmedSubject = subjectId.trim();
        if (!UUID_RE.test(trimmedSubject)) {
            notify.warning(toasts.validationTitle, {
                description: lockSubject ? toasts.subjectId : toasts.pickSubject[subjectType],
            });
            return;
        }
        const collected = collectQaScores(criteria, scores, status === "published", toasts);
        if (!collected) return;

        try {
            await createMutation.mutateAsync({
                scorecard_id: scorecardId,
                subject_type: subjectType,
                subject_id: trimmedSubject,
                ...(agent ? { reviewed_agent_id: agent.id } : {}),
                ...(Object.keys(collected).length > 0 ? { scores: collected } : {}),
                ...(comment.trim() ? { overall_comment: comment.trim() } : {}),
                status,
            });
            notify.success(status === "published" ? toasts.published : toasts.savedDraft);
            handleClose();
        } catch (error: any) {
            notify.error(toasts.errorTitle, { description: error?.message || toasts.createFailed });
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose} maxWidth="sm">
            <DialogContent>
                <DialogHeader className="p-0 m-0">
                    <DialogTitle
                        className="text-[#5479EE] p-0 m-0"
                        style={{ fontSize: "22px", fontWeight: "bold", padding: 0, margin: 0 }}
                    >
                        {text.title}
                    </DialogTitle>
                    <p className="text-sm text-gray-500 mt-1">{text.description}</p>
                </DialogHeader>

                <div className="space-y-4 py-4">
                    {/* Scorecard */}
                    <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500">{text.scorecard}</label>
                        <AppSelect
                            isBgWhite
                            fullWidth
                            value={scorecardId}
                            options={activeScorecards.map((s) => ({ value: s.id, label: s.name }))}
                            onChange={(e) => {
                                setScorecardId(e.target.value as string);
                                setScores({});
                            }}
                        />
                        {!isLoadingScorecards && activeScorecards.length === 0 && (
                            <p className="text-xs text-amber-600">{text.noScorecards}</p>
                        )}
                    </div>

                    {/* Subject */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-500">{text.subjectType}</label>
                            <AppSelect
                                isBgWhite
                                fullWidth
                                value={subjectType}
                                options={SUBJECT_TYPES.map((value) => ({ value, label: t.qa.subjectTypes[value] }))}
                                disabled={lockSubject}
                                onChange={(e) => {
                                    // A ticket is no conversation: pick again.
                                    setSubjectType(e.target.value as QaSubjectType);
                                    setSubject(null);
                                    setSubjectId("");
                                }}
                            />
                        </div>
                        {lockSubject ? (
                            <div className="space-y-1 sm:col-span-2">
                                <label className="text-xs font-medium text-gray-500">{text.subjectId}</label>
                                <AppInput isBgWhite fullWidth value={subjectId} disabled />
                            </div>
                        ) : (
                            <div className="space-y-1 sm:col-span-2">
                                <label className="text-xs font-medium text-gray-500">{text.subject}</label>
                                <QaSubjectPicker
                                    key={subjectType}
                                    subjectType={subjectType}
                                    enabled={isOpen}
                                    value={
                                        subject ??
                                        (subjectId ? { id: subjectId, subject_type: subjectType, title: subjectId } : null)
                                    }
                                    onChange={(picked) => {
                                        setSubject(picked);
                                        setSubjectId(picked?.id ?? "");
                                    }}
                                />
                                <p className="text-[11px] text-gray-400">{text.subjectSearchHint}</p>
                            </div>
                        )}
                    </div>

                    {/* Reviewed agent */}
                    <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500">{text.reviewedAgent}</label>
                        <QaAgentPicker value={agent} onChange={setAgent} placeholder={text.autoDetect} />
                        <p className="text-[11px] text-gray-400">{text.agentHint}</p>
                    </div>

                    {/* Criteria scoring */}
                    {selected && (
                        <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50/60 p-3">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-medium text-gray-700">{text.scores}</p>
                                <span className="text-xs font-semibold tabular-nums text-gray-500">
                                    {scoredTotal} / {maxTotal} ({pct(scoredTotal, maxTotal)}%)
                                </span>
                            </div>
                            <ScoreBar value={pct(scoredTotal, maxTotal)} />
                            <div className="space-y-2 pt-1">
                                {criteria.map((c, i) => (
                                    <div key={c.key} className="rounded-lg border border-gray-200 bg-white p-2">
                                        {c.section && (i === 0 || criteria[i - 1]?.section !== c.section) && (
                                            <p className="mb-1 text-[10.5px] font-bold uppercase tracking-wider text-gray-400">
                                                {c.section}
                                            </p>
                                        )}
                                        <div className="flex items-center justify-between gap-3">
                                            <span className="min-w-0 flex-1 truncate text-sm text-gray-800" title={c.label}>
                                                {c.label}
                                            </span>
                                            <div className="flex shrink-0 items-center gap-1.5">
                                                <AppInput
                                                    isBgWhite
                                                    type="number"
                                                    inputProps={{ min: 0, max: c.max_points }}
                                                    value={scores[c.key] ?? ""}
                                                    onChange={(e) =>
                                                        setScores((prev) => ({ ...prev, [c.key]: e.target.value }))
                                                    }
                                                    className="w-20"
                                                />
                                                <span className="text-xs text-gray-400">/ {c.max_points}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Overall comment */}
                    <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500">{text.overallComment}</label>
                        <AppTextarea
                            isBgWhite
                            fullWidth
                            multiline
                            minRows={3}
                            placeholder={text.commentPlaceholder}
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                        />
                    </div>
                </div>

                <div className="flex justify-end gap-2">
                    <AppButton variantStyle="outline" onClick={handleClose}>
                        {text.cancel}
                    </AppButton>
                    <AppButton
                        variantStyle="outline"
                        onClick={() => handleSave("draft")}
                        disabled={createMutation.isPending}
                    >
                        {text.saveDraft}
                    </AppButton>
                    <AppButton
                        variantStyle="primary"
                        onClick={() => handleSave("published")}
                        disabled={createMutation.isPending}
                    >
                        {createMutation.isPending ? text.saving : text.publish}
                    </AppButton>
                </div>
            </DialogContent>
        </Dialog>
    );
}
