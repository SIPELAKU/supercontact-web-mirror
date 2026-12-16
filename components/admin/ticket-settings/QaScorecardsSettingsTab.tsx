"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ClipboardCheck, Pencil, Plus, Trash2 } from "lucide-react";
import { Switch } from "@mui/material";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText, pluralText } from "@/lib/utils/language";
import {
    useCreateQaScorecard,
    useDeleteQaScorecard,
    useQaScorecards,
    useUpdateQaScorecard,
} from "@/lib/hooks/useQa";
import type { QaCriterion, QaScorecard } from "@/lib/api/qa";

// Client-side mirror of the backend's criteria validation: non-empty label,
// integer points 1..100, unique non-empty keys.
const MAX_POINTS_MIN = 1;
const MAX_POINTS_MAX = 100;

// Editor row state - points kept as a string so partially-typed values
// ("", "1.") don't fight the input; parsed + validated on save.
interface CriterionRow {
    key: string;
    label: string;
    maxPoints: string;
    section: string;
}

const slugify = (value: string) =>
    value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 64);

export default function QaScorecardsSettingsTab() {
    const { t } = useT();
    const text = t.ticketSettings.qaScorecards;
    const common = t.ticketSettings.common;
    const { data: scorecards = [], isLoading } = useQaScorecards();

    const createMutation = useCreateQaScorecard();
    const updateMutation = useUpdateQaScorecard();
    const deleteMutation = useDeleteQaScorecard();

    const [editingId, setEditingId] = useState<string | null>(null);
    const [name, setName] = useState("");
    const [isActive, setIsActive] = useState(true);
    const [rows, setRows] = useState<CriterionRow[]>([]);
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

    const resetForm = () => {
        setEditingId(null);
        setName("");
        setIsActive(true);
        setRows([]);
    };

    const handleEdit = (scorecard: QaScorecard) => {
        setEditingId(scorecard.id);
        setName(scorecard.name);
        setIsActive(scorecard.is_active);
        setRows(
            (scorecard.criteria || []).map((c) => ({
                key: c.key,
                label: c.label,
                maxPoints: String(c.max_points ?? ""),
                section: c.section || "",
            }))
        );
    };

    // --- Criteria editor ---
    const addRow = () =>
        setRows((prev) => [...prev, { key: "", label: "", maxPoints: "5", section: "" }]);

    const updateRow = (index: number, patch: Partial<CriterionRow>) =>
        setRows((prev) =>
            prev.map((row, i) => {
                if (i !== index) return row;
                const next = { ...row, ...patch };
                // Auto-derive the key from the label while the key still
                // "follows" the label (empty or equal to the old label's slug).
                // Once the user hand-edits the key, it stops following.
                if (
                    patch.label !== undefined &&
                    patch.key === undefined &&
                    (row.key === "" || row.key === slugify(row.label))
                ) {
                    next.key = slugify(patch.label);
                }
                return next;
            })
        );

    const removeRow = (index: number) => setRows((prev) => prev.filter((_, i) => i !== index));

    const moveRow = (index: number, dir: -1 | 1) =>
        setRows((prev) => {
            const next = [...prev];
            const target = index + dir;
            if (target < 0 || target >= next.length) return prev;
            [next[index], next[target]] = [next[target], next[index]];
            return next;
        });

    // Mirrors the backend's rules so a bad payload never leaves the client:
    // non-empty label, integer 1..100 points, unique non-empty keys.
    const validate = (): QaCriterion[] | null => {
        if (!name.trim()) {
            notify.warning(common.validationTitle, { description: text.nameRequired });
            return null;
        }
        if (rows.length === 0) {
            notify.warning(common.validationTitle, {
                description: text.criterionRequired,
            });
            return null;
        }

        const seenKeys = new Set<string>();
        const criteria: QaCriterion[] = [];
        for (let i = 0; i < rows.length; i++) {
            const row = rows[i];
            const label = row.label.trim();
            if (!label) {
                notify.warning(common.validationTitle, {
                    description: formatText(text.labelRequired, { n: i + 1 }),
                });
                return null;
            }
            const key = (row.key.trim() || slugify(label)).toLowerCase();
            if (!key) {
                notify.warning(common.validationTitle, {
                    description: formatText(text.keyRequired, { n: i + 1 }),
                });
                return null;
            }
            if (seenKeys.has(key)) {
                notify.warning(common.validationTitle, {
                    description: formatText(text.keyDuplicate, { n: i + 1, key }),
                });
                return null;
            }
            seenKeys.add(key);

            const points = Number(row.maxPoints);
            if (
                !Number.isInteger(points) ||
                points < MAX_POINTS_MIN ||
                points > MAX_POINTS_MAX
            ) {
                notify.warning(common.validationTitle, {
                    description: formatText(text.pointsInvalid, {
                        n: i + 1,
                        min: MAX_POINTS_MIN,
                        max: MAX_POINTS_MAX,
                    }),
                });
                return null;
            }

            const section = row.section.trim();
            criteria.push({ key, label, max_points: points, ...(section ? { section } : {}) });
        }
        return criteria;
    };

    const handleSave = async () => {
        const criteria = validate();
        if (!criteria) return;

        const payload = { name: name.trim(), is_active: isActive, criteria };
        try {
            if (editingId) {
                await updateMutation.mutateAsync({ id: editingId, data: payload });
                notify.success(text.updated);
            } else {
                await createMutation.mutateAsync(payload);
                notify.success(text.created);
            }
            resetForm();
        } catch (error: any) {
            // Surfaces the friendly 409 dup-name message from the API layer.
            notify.error(common.errorTitle, { description: error?.message || text.saveFailed });
        }
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;
        try {
            await deleteMutation.mutateAsync(deleteTarget.id);
            notify.success(text.deleted);
            if (editingId === deleteTarget.id) resetForm();
            setDeleteTarget(null);
        } catch (error: any) {
            notify.error(common.errorTitle, { description: error?.message || text.deleteFailed });
        }
    };

    const totalPoints = (criteria: QaCriterion[]) =>
        criteria.reduce((sum, c) => sum + (Number(c.max_points) || 0), 0);

    return (
        <div className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">{text.description}</p>

            {/* Editor */}
            <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50/60 p-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1 sm:col-span-2">
                        <label className="text-xs font-medium text-gray-500">{text.scorecardName}</label>
                        <AppInput
                            isBgWhite
                            fullWidth
                            placeholder={text.namePlaceholder}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                    </div>
                    <div className="flex items-end">
                        <label className="flex h-10 items-center gap-2 text-sm text-gray-700">
                            <Switch
                                size="small"
                                checked={isActive}
                                onChange={(e) => setIsActive(e.target.checked)}
                                inputProps={{ "aria-label": text.activeSwitch }}
                            />
                            {common.active}
                        </label>
                    </div>
                </div>

                {/* Criteria editor */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-gray-700">{text.criteria}</p>
                        <AppButton variantStyle="outline" onClick={addRow} startIcon={<Plus size={14} />}>
                            {text.addCriterion}
                        </AppButton>
                    </div>

                    {rows.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-gray-200 bg-white px-3 py-4 text-center text-xs text-gray-400">
                            {text.noCriteria}
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {rows.map((row, index) => (
                                <div
                                    key={index}
                                    className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-white p-2"
                                >
                                    <span className="w-5 text-center text-xs font-medium text-gray-400">
                                        {index + 1}
                                    </span>
                                    <div className="min-w-[11rem] flex-[2]">
                                        <AppInput
                                            isBgWhite
                                            fullWidth
                                            placeholder={text.labelPlaceholder}
                                            value={row.label}
                                            onChange={(e) => updateRow(index, { label: e.target.value })}
                                        />
                                    </div>
                                    <div className="min-w-[8rem] flex-1">
                                        <AppInput
                                            isBgWhite
                                            fullWidth
                                            placeholder={text.keyPlaceholder}
                                            value={row.key}
                                            onChange={(e) =>
                                                updateRow(index, { key: e.target.value })
                                            }
                                        />
                                    </div>
                                    <div className="w-24">
                                        <AppInput
                                            isBgWhite
                                            fullWidth
                                            type="number"
                                            placeholder={text.pointsPlaceholder}
                                            inputProps={{ min: MAX_POINTS_MIN, max: MAX_POINTS_MAX }}
                                            value={row.maxPoints}
                                            onChange={(e) =>
                                                updateRow(index, { maxPoints: e.target.value })
                                            }
                                        />
                                    </div>
                                    <div className="min-w-[9rem] flex-1">
                                        <AppInput
                                            isBgWhite
                                            fullWidth
                                            placeholder={text.sectionPlaceholder}
                                            value={row.section}
                                            onChange={(e) =>
                                                updateRow(index, { section: e.target.value })
                                            }
                                        />
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <button
                                            type="button"
                                            onClick={() => moveRow(index, -1)}
                                            disabled={index === 0}
                                            className="text-gray-300 hover:text-gray-700 disabled:opacity-30"
                                            aria-label={t.ticketSettings.ticketForms.moveUp}
                                        >
                                            <ArrowUp size={16} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => moveRow(index, 1)}
                                            disabled={index === rows.length - 1}
                                            className="text-gray-300 hover:text-gray-700 disabled:opacity-30"
                                            aria-label={t.ticketSettings.ticketForms.moveDown}
                                        >
                                            <ArrowDown size={16} />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => removeRow(index)}
                                            className="text-gray-300 hover:text-red-500"
                                            aria-label={text.removeCriterion}
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="flex items-center justify-end gap-3">
                    {editingId && (
                        <AppButton variantStyle="outline" onClick={resetForm}>
                            {common.cancel}
                        </AppButton>
                    )}
                    <AppButton
                        onClick={handleSave}
                        disabled={createMutation.isPending || updateMutation.isPending}
                        startIcon={editingId ? undefined : <Plus size={16} />}
                    >
                        {editingId ? text.save : text.add}
                    </AppButton>
                </div>
            </div>

            {/* List */}
            {isLoading ? (
                <p className="text-sm text-gray-400">{text.loading}</p>
            ) : scorecards.length === 0 ? (
                <EmptyState
                    icon={ClipboardCheck}
                    title={text.empty}
                    description={text.emptyDescription}
                />
            ) : (
                <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200">
                    {scorecards.map((scorecard) => (
                        <li
                            key={scorecard.id}
                            className="flex items-center justify-between gap-3 px-4 py-3"
                        >
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="truncate text-sm font-medium text-gray-900">
                                        {scorecard.name}
                                    </span>
                                    <span
                                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                            scorecard.is_active
                                                ? "bg-emerald-50 text-emerald-700"
                                                : "bg-gray-100 text-gray-500"
                                        }`}
                                    >
                                        {scorecard.is_active ? common.active : common.inactive}
                                    </span>
                                </div>
                                <p className="mt-0.5 truncate text-xs text-gray-400">
                                    {pluralText(text.summary, (scorecard.criteria || []).length, undefined, {
                                        points: totalPoints(scorecard.criteria || []),
                                    })}
                                    {scorecard.criteria?.length
                                        ? ` · ${scorecard.criteria.map((c) => c.label).join(", ")}`
                                        : ""}
                                </p>
                            </div>
                            <div className="flex shrink-0 gap-2">
                                <button
                                    onClick={() => handleEdit(scorecard)}
                                    className="text-gray-300 hover:text-gray-700"
                                    aria-label={text.edit}
                                >
                                    <Pencil size={16} />
                                </button>
                                <button
                                    onClick={() =>
                                        setDeleteTarget({ id: scorecard.id, name: scorecard.name })
                                    }
                                    className="text-gray-300 hover:text-red-500"
                                    aria-label={text.delete}
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            )}

            <ConfirmationPopup
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleConfirmDelete}
                title={text.deleteTitle}
                description={formatText(text.deleteDescription, { name: deleteTarget?.name ?? "" })}
                confirmText={common.delete}
                cancelText={common.cancel}
                variant="danger"
                isLoading={deleteMutation.isPending}
            />
        </div>
    );
}
