"use client";

import { useEffect, useState } from "react";
import { Chip } from "@mui/material";
import { Pencil, Percent } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppDialog } from "@/components/ui/app-dialog";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { AppTabs } from "@/components/ui/app-tabs";
import { EmptyState } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import BulkPriceUpdateDialog from "@/components/admin/catalog-settings/BulkPriceUpdateDialog";
import PriceListAssignmentsTab from "@/components/admin/catalog-settings/PriceListAssignmentsTab";
import PriceListPricesTab from "@/components/admin/catalog-settings/PriceListPricesTab";
import { PRICE_LIST_ROUNDINGS } from "@/lib/constants/price-list";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { extractFieldErrors } from "@/lib/api/catalog-http";
import { usePriceList, useUpdatePriceList } from "@/lib/hooks/usePriceLists";
import { dateLocale, formatText, valueLabel } from "@/lib/utils/language";
import { formatValidityRange } from "@/lib/utils/priceGrid";
import {
    PRICE_LIST_NAME_MAX_LENGTH,
    type PriceList,
    type PriceListRounding,
    type PriceListUpdate,
} from "@/lib/types/PriceList";

type TabValue = "prices" | "assignments";

interface EditDraft {
    name: string;
    priority: string;
    rounding: PriceListRounding;
    markupPercent: string;
    isDefault: boolean;
    allowManualOverride: boolean;
    validFrom: string;
    validUntil: string;
}

function draftFrom(row: PriceList): EditDraft {
    return {
        name: row.name,
        priority: String(row.priority ?? 0),
        rounding: row.rounding,
        markupPercent: row.markup_percent ?? "",
        isDefault: row.is_default,
        allowManualOverride: row.allow_manual_override,
        validFrom: row.valid_from ?? "",
        validUntil: row.valid_until ?? "",
    };
}

export default function PriceListDetail({ priceListId }: { priceListId: string }) {
    const { t, language } = useT();
    const listText = t.catalogSettings.priceLists;
    const text = listText.detail;
    const common = t.catalogSettings.common;
    const { data: priceList, isLoading, isError, refetch } = usePriceList(priceListId);
    const updateMutation = useUpdatePriceList();

    const [tab, setTab] = useState<TabValue>("prices");
    const [bulkOpen, setBulkOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [draft, setDraft] = useState<EditDraft | null>(null);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    /** Local problems are kept as marks (keys of `catalogSettings.errors`); an
     *  API message shows as it came. */
    const errorText = (field: string) => valueLabel(t.catalogSettings.errors, fieldErrors[field]) || undefined;
    // Bumped after a bulk run so the prices table restarts from batch 1.
    const [mutationSeq, setMutationSeq] = useState(0);

    useEffect(() => {
        if (priceList && editOpen && draft === null) setDraft(draftFrom(priceList));
    }, [priceList, editOpen, draft]);

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-16">
                <Spinner />
            </div>
        );
    }

    if (isError || !priceList) {
        return (
            <EmptyState
                title={text.notFound}
                description={common.notFoundDescription}
                action={{ label: common.retry, onClick: () => refetch() }}
            />
        );
    }

    const openEditor = () => {
        setDraft(draftFrom(priceList));
        setFieldErrors({});
        setEditOpen(true);
    };

    const handleSave = async () => {
        if (!draft) return;
        const name = draft.name.trim();
        const problems: Record<string, string> = {};
        if (!name) problems.name = "nameRequired";
        else if (name.length > PRICE_LIST_NAME_MAX_LENGTH)
            problems.name = "nameTooLong";
        if (draft.validFrom && draft.validUntil && draft.validUntil < draft.validFrom)
            problems.valid_until = "endBeforeStart";
        if (Object.keys(problems).length > 0) {
            setFieldErrors(problems);
            return;
        }

        const priority = Number(draft.priority) || 0;
        const markup = draft.markupPercent.trim() === "" ? null : Number(draft.markupPercent);
        const patch: PriceListUpdate = {};
        if (name !== priceList.name) patch.name = name;
        if (priority !== priceList.priority) patch.priority = priority;
        if (draft.rounding !== priceList.rounding) patch.rounding = draft.rounding;
        if (
            (markup === null ? null : String(markup)) !==
            (priceList.markup_percent === null ? null : String(Number(priceList.markup_percent)))
        )
            patch.markup_percent = markup;
        if (draft.isDefault !== priceList.is_default) patch.is_default = draft.isDefault;
        if (draft.allowManualOverride !== priceList.allow_manual_override)
            patch.allow_manual_override = draft.allowManualOverride;
        if ((draft.validFrom || null) !== (priceList.valid_from ?? null))
            patch.valid_from = draft.validFrom || null;
        if ((draft.validUntil || null) !== (priceList.valid_until ?? null))
            patch.valid_until = draft.validUntil || null;

        if (Object.keys(patch).length === 0) {
            notify.info(common.noChanges);
            setEditOpen(false);
            return;
        }

        try {
            await updateMutation.mutateAsync({ id: priceList.id, data: patch });
            notify.success(listText.updated);
            setEditOpen(false);
        } catch (error: any) {
            const fe = extractFieldErrors(error);
            const known = Object.keys(fe).filter((k) => k !== "_");
            if (known.length > 0) setFieldErrors(fe);
            if (known.length === 0 || fe._)
                notify.error(common.saveFailed, { description: fe._ ?? error?.message });
        }
    };

    return (
        <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-3 rounded-xl border bg-white p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-gray-900">{priceList.name}</h2>
                        <span className="font-mono text-xs text-gray-500">{priceList.code}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        {priceList.is_default && <Chip label={common.default} color="primary" size="small" />}
                        <Chip
                            label={priceList.status === "active" ? common.active : common.archived}
                            color={priceList.status === "active" ? "success" : "default"}
                            size="small"
                        />
                        <Chip label={priceList.currency} size="small" variant="outlined" />
                        <Chip label={formatText(common.priorityChip, { priority: priceList.priority })} size="small" variant="outlined" />
                        <Chip label={listText.roundings[priceList.rounding]} size="small" variant="outlined" />
                        {priceList.markup_percent !== null && (
                            <Chip
                                label={formatText(text.costPlusChip, { percent: priceList.markup_percent })}
                                size="small"
                                variant="outlined"
                            />
                        )}
                        <Chip
                            label={priceList.allow_manual_override ? text.manualAllowed : text.manualBlocked}
                            color={priceList.allow_manual_override ? "warning" : "default"}
                            size="small"
                            variant="outlined"
                        />
                        <Chip
                            label={
                                priceList.valid_from || priceList.valid_until
                                    ? formatValidityRange(
                                          {
                                              valid_from: priceList.valid_from ?? "",
                                              valid_until: priceList.valid_until,
                                          },
                                          t.productDetail.prices,
                                          dateLocale(language)
                                      )
                                    : common.alwaysValid
                            }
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
                    <AppButton variantStyle="outline" onClick={() => setBulkOpen(true)}>
                        <Percent className="mr-1.5 h-4 w-4" />
                        {text.bulk}
                    </AppButton>
                </div>
            </div>

            <AppTabs<TabValue>
                value={tab}
                onChange={setTab}
                tabs={[
                    { value: "prices", label: text.tabPrices },
                    { value: "assignments", label: text.tabAssignments },
                ]}
            />

            {tab === "prices" ? (
                <PriceListPricesTab priceList={priceList} refreshKey={mutationSeq} />
            ) : (
                <PriceListAssignmentsTab priceList={priceList} />
            )}

            <BulkPriceUpdateDialog
                open={bulkOpen}
                onClose={() => setBulkOpen(false)}
                priceList={priceList}
                onDone={() => setMutationSeq((s) => s + 1)}
            />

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
                            onClick={handleSave}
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
                                inputProps={{ maxLength: PRICE_LIST_NAME_MAX_LENGTH }}
                                error={!!fieldErrors.name}
                                helperText={errorText("name")}
                            />
                        </div>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-xs font-medium">{common.priority}</label>
                                <AppInput
                                    isBgWhite
                                    type="number"
                                    value={draft.priority}
                                    onChange={(e) => setDraft({ ...draft, priority: e.target.value })}
                                    inputProps={{ step: 1 }}
                                    helperText={common.priorityHint}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">{listText.rounding}</label>
                                <AppSelect
                                    isBgWhite
                                    fullWidth
                                    value={draft.rounding}
                                    options={PRICE_LIST_ROUNDINGS.map((value) => ({
                                        value,
                                        label: listText.roundings[value],
                                    }))}
                                    onChange={(e) =>
                                        setDraft({ ...draft, rounding: e.target.value as PriceListRounding })
                                    }
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">{listText.markup}</label>
                                <AppInput
                                    isBgWhite
                                    type="number"
                                    value={draft.markupPercent}
                                    onChange={(e) => setDraft({ ...draft, markupPercent: e.target.value })}
                                    placeholder={listText.markupPlaceholder}
                                    inputProps={{ min: 0, step: 0.01 }}
                                    error={!!fieldErrors.markup_percent}
                                    helperText={errorText("markup_percent")}
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">{common.validFrom}</label>
                                <input
                                    type="date"
                                    aria-label={common.validFrom}
                                    value={draft.validFrom}
                                    onChange={(e) => setDraft({ ...draft, validFrom: e.target.value })}
                                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-[#5479EE] focus:outline-none"
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-xs font-medium">{common.validUntil}</label>
                                <input
                                    type="date"
                                    aria-label={common.validUntil}
                                    value={draft.validUntil}
                                    onChange={(e) => setDraft({ ...draft, validUntil: e.target.value })}
                                    className={`w-full rounded-lg border bg-white px-3 py-2 text-sm focus:border-[#5479EE] focus:outline-none ${
                                        fieldErrors.valid_until ? "border-red-500" : "border-gray-200"
                                    }`}
                                />
                                {fieldErrors.valid_until && (
                                    <p className="mt-1 text-xs text-red-600">{errorText("valid_until")}</p>
                                )}
                            </div>
                        </div>
                        <label className="flex items-center gap-2 text-sm">
                            <Switch
                                checked={draft.isDefault}
                                onCheckedChange={(checked) => setDraft({ ...draft, isDefault: checked })}
                            />
                            {listText.defaultSwitch}
                        </label>
                        <label className="flex items-center gap-2 text-sm">
                            <Switch
                                checked={draft.allowManualOverride}
                                onCheckedChange={(checked) =>
                                    setDraft({ ...draft, allowManualOverride: checked })
                                }
                            />
                            {listText.manualSwitch}
                        </label>
                    </div>
                )}
            </AppDialog>
        </div>
    );
}
