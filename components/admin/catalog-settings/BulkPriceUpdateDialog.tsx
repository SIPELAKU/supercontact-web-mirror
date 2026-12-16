"use client";

// components/admin/catalog-settings/BulkPriceUpdateDialog.tsx
//
// "Copy another list's prices, plus or minus a percentage."
//
// The preview is the SERVER's: on every parameter change the dialog calls the
// same endpoint with `dry_run: true` and renders the report it returns. That
// is the whole point - the old design recomputed the percentage and the
// rounding in JS floats and asked the user to confirm a number the server had
// never agreed to, with no affected-row count and no undo (spec S3-10).
//
// It is an AppDialog and not the toolbar's BulkActionsBar: that bar is one row
// tall, sits inline in the left toolbar slot, and cannot hold three inputs plus
// an affected-row count without bringing back the overlay defect its own
// comment records.

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppDialog } from "@/components/ui/app-dialog";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { Switch } from "@/components/ui/switch";
import { notify } from "@/lib/notifications";
import { extractFieldErrors } from "@/lib/api/catalog-http";
import { formatRupiah } from "@/lib/helper/currency";
import { useDebounce } from "@/lib/hooks/useDebounce";
import {
    useActivePriceLists,
    useBulkPricePreview,
    useBulkUpdatePrices,
} from "@/lib/hooks/usePriceLists";
import { useT } from "@/lib/hooks/useT";
import { PRICE_LIST_ROUNDINGS } from "@/lib/constants/price-list";
import { dateLocale, formatText, pluralText, valueLabel } from "@/lib/utils/language";
import { formatMinQuantity } from "@/lib/utils/priceGrid";
import { richText } from "@/lib/utils/richText";
import type { BulkPriceUpdateRequest, PriceList, PriceListRounding } from "@/lib/types/PriceList";

export default function BulkPriceUpdateDialog({
    open,
    onClose,
    priceList,
    onDone,
}: {
    open: boolean;
    onClose: () => void;
    priceList: PriceList;
    onDone?: () => void;
}) {
    const { t, language } = useT();
    const listText = t.catalogSettings.priceLists;
    const text = listText.bulk;
    const common = t.catalogSettings.common;
    const locale = dateLocale(language);
    const [sourceId, setSourceId] = useState("");
    const [percent, setPercent] = useState("0");
    const [rounding, setRounding] = useState<PriceListRounding>(priceList.rounding);
    const [includeMissing, setIncludeMissing] = useState(false);
    const [validFrom, setValidFrom] = useState("");
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    /** Local problems are kept as marks (keys of `text.errors`); an API message
     *  shows as it came. */
    const errorText = (field: string) => valueLabel(text.errors, fieldErrors[field]) || undefined;

    const { data: listsData } = useActivePriceLists({ enabled: open });
    const applyMutation = useBulkUpdatePrices();

    useEffect(() => {
        if (!open) return;
        setSourceId("");
        setPercent("0");
        setRounding(priceList.rounding);
        setIncludeMissing(false);
        setValidFrom("");
        setFieldErrors({});
    }, [open, priceList.rounding]);

    const sourceOptions = useMemo(
        () =>
            (listsData?.price_lists ?? [])
                // Copying a list onto itself is not a percentage edit, it is a
                // no-op the server would have to refuse.
                .filter((row) => row.id !== priceList.id)
                .map((row) => ({ value: row.id, label: `${row.name} (${row.code})` })),
        [listsData, priceList.id]
    );

    const percentValue = Number(percent);
    const percentValid = percent.trim() !== "" && Number.isFinite(percentValue);

    const request: BulkPriceUpdateRequest | null = useMemo(() => {
        if (!sourceId || !percentValid) return null;
        return {
            source_price_list_id: sourceId,
            percent: percentValue,
            rounding,
            include_missing: includeMissing,
            valid_from: validFrom || null,
        };
    }, [sourceId, percentValid, percentValue, rounding, includeMissing, validFrom]);

    // Debounced so typing "-10" does not fire a request per keystroke.
    const debouncedRequest = useDebounce(request, 450);
    const {
        data: preview,
        isFetching: previewing,
        error: previewError,
    } = useBulkPricePreview(priceList.id, debouncedRequest, { enabled: open });

    const previewMessage =
        previewError instanceof Error ? previewError.message : previewError ? String(previewError) : null;

    // WHAT IS CONFIRMED MUST BE WHAT IS APPLIED. `request` is a useMemo, so
    // once the debounce settles `debouncedRequest` holds the IDENTICAL
    // reference; while it does not, the numbers on screen were computed for
    // the PREVIOUS parameters (`keepPreviousData`), and "Terapkan" would post
    // the new ones. Flipping the "termasuk produk..." switch and clicking
    // Terapkan is two clicks well inside 450 ms - it would have run over
    // every sellable product while the dialog said "12 baris".
    const previewIsCurrent = debouncedRequest === request;
    const previewIsStale = !previewIsCurrent || previewing;
    const canApply =
        !!request && !previewIsStale && !!preview && !previewMessage && !applyMutation.isPending;

    const handleApply = async () => {
        // The button is disabled in this state; the guard is here so no other
        // path (Enter, a stray click during the debounce) can apply figures
        // the preview never described.
        if (request && !canApply) return;
        if (!request) {
            setFieldErrors({
                source_price_list_id: sourceId ? "" : "sourceRequired",
                percent: percentValid ? "" : "percentRequired",
            });
            return;
        }
        try {
            const result = await applyMutation.mutateAsync({
                priceListId: priceList.id,
                data: { ...request, dry_run: false },
            });
            notify.success(text.done, {
                description: formatText(text.doneDescription, {
                    closed: result.closed.toLocaleString(locale),
                    created: result.inserted.toLocaleString(locale),
                }),
            });
            if (result.skipped.length > 0) {
                notify.warning(pluralText(text.skippedToast, result.skipped.length, locale), {
                    description: result.skipped
                        .slice(0, 3)
                        .map((row) => `${row.sku ?? row.product_id}: ${row.reason}`)
                        .join("; "),
                });
            }
            onDone?.();
            onClose();
        } catch (error: any) {
            const fe = extractFieldErrors(error);
            const known = Object.keys(fe).filter((k) => k !== "_");
            if (known.length > 0) setFieldErrors(fe);
            notify.error(text.failed, { description: fe._ ?? error?.message });
        }
    };

    return (
        <AppDialog
            open={open}
            onClose={onClose}
            maxWidth="md"
            title={formatText(text.title, { name: priceList.name })}
            description={text.description}
            actions={
                <>
                    <AppButton variantStyle="outline" onClick={onClose}>
                        {common.cancel}
                    </AppButton>
                    <AppButton
                        onClick={handleApply}
                        disabled={!canApply}
                        isLoading={applyMutation.isPending}
                    >
                        {text.apply}
                    </AppButton>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-xs font-medium">{text.source}</label>
                        <AppSelect
                            isBgWhite
                            fullWidth
                            value={sourceId}
                            placeholder={sourceOptions.length === 0 ? text.noSource : text.chooseSource}
                            options={sourceOptions}
                            disabled={sourceOptions.length === 0}
                            onChange={(e) => setSourceId(String(e.target.value))}
                            error={!!fieldErrors.source_price_list_id}
                            helperText={errorText("source_price_list_id")}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-medium">{text.percent}</label>
                        <AppInput
                            isBgWhite
                            type="number"
                            value={percent}
                            onChange={(e) => setPercent(e.target.value)}
                            inputProps={{ step: 0.01 }}
                            endIcon={<span className="text-gray-500">%</span>}
                            error={!!fieldErrors.percent}
                            helperText={errorText("percent") ?? text.percentHint}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-medium">{listText.rounding}</label>
                        <AppSelect
                            isBgWhite
                            fullWidth
                            value={rounding}
                            options={PRICE_LIST_ROUNDINGS.map((value) => ({ value, label: listText.roundings[value] }))}
                            onChange={(e) => setRounding(e.target.value as PriceListRounding)}
                            helperText={text.roundingHint}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-xs font-medium">{common.validFrom}</label>
                        <input
                            type="date"
                            aria-label={common.validFrom}
                            value={validFrom}
                            onChange={(e) => setValidFrom(e.target.value)}
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-[#5479EE] focus:outline-none"
                        />
                        <p className="mt-1 text-xs text-gray-500">{common.startsToday}</p>
                    </div>
                </div>

                <label className="flex items-start gap-2 text-sm">
                    <Switch checked={includeMissing} onCheckedChange={setIncludeMissing} />
                    <span>
                        {text.includeMissing}
                        <span className="block text-xs text-muted-foreground">{text.includeMissingHint}</span>
                    </span>
                </label>

                <div className="rounded-lg border bg-muted/30 p-4 text-sm">
                    <div className="mb-2 flex items-center gap-2 font-medium">
                        {text.preview}
                        {previewIsStale && request && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-gray-500" />
                        )}
                    </div>

                    {!request && (
                        <p className="text-muted-foreground">{text.previewHint}</p>
                    )}

                    {/* The figures below belong to the parameters that were
                        previewed. While a change is still settling they would
                        be attributable to parameters that are no longer set,
                        so they are replaced rather than dimmed. */}
                    {request && previewIsStale && (
                        <p className="text-muted-foreground" aria-live="polite">
                            {text.recalculating}
                        </p>
                    )}

                    {request && !previewIsStale && previewMessage && (
                        <p className="flex items-start gap-2 text-red-600">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                            {previewMessage}
                        </p>
                    )}

                    {request && !previewIsStale && !previewMessage && preview && (
                        <div className="flex flex-col gap-2">
                            <p>
                                {richText(text.result, {
                                    closed: (
                                        <span className="font-semibold">{preview.closed.toLocaleString(locale)}</span>
                                    ),
                                    created: (
                                        <span className="font-semibold">
                                            {preview.inserted.toLocaleString(locale)}
                                        </span>
                                    ),
                                })}
                            </p>
                            {preview.sample.length > 0 && (
                                <ul className="space-y-0.5 text-xs text-muted-foreground">
                                    {preview.sample.map((row) => (
                                        <li key={`${row.product_id}-${row.min_quantity}`}>
                                            {formatText(text.sample, {
                                                product: row.sku ?? row.product_id,
                                                quantity: formatMinQuantity(row.min_quantity),
                                                from: row.old_price
                                                    ? formatRupiah(row.old_price, { decimals: 2 })
                                                    : text.noPriceYet,
                                                to: formatRupiah(row.new_price, { decimals: 2 }),
                                            })}
                                        </li>
                                    ))}
                                </ul>
                            )}
                            {preview.skipped.length > 0 && (
                                <div className="text-xs text-amber-700">
                                    {pluralText(text.skipped, preview.skipped.length, locale, {
                                        list:
                                            preview.skipped
                                                .slice(0, 3)
                                                .map((row) => `${row.sku ?? row.product_id} (${row.reason})`)
                                                .join(", ") + (preview.skipped.length > 3 ? ", ..." : ""),
                                    })}
                                </div>
                            )}
                            {preview.inserted === 0 && preview.closed === 0 && (
                                <p className="text-muted-foreground">{text.nothing}</p>
                            )}
                        </div>
                    )}
                </div>

                <p className="text-xs text-muted-foreground">{text.note}</p>
            </div>
        </AppDialog>
    );
}
