"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { AppInput } from "@/components/ui/app-input";
import { AppButton } from "@/components/ui/app-button";
import { AppSelect } from "@/components/ui/app-select";
import { useCreateSuppressionEntry } from "@/lib/hooks/useCompliance";
import { notify } from "@/lib/notifications";
import { handleError } from "@/lib/utils/errorHandler";
import { SuppressionEntryType } from "@/lib/types/compliance";
import { useT } from "@/lib/hooks/useT";

interface AddSuppressionEntryModalProps {
    open: boolean;
    onClose: () => void;
    /** After the entry is saved, before the modal closes: the page reloads its list. */
    onSaved?: () => void;
}

const ENTRY_TYPES: SuppressionEntryType[] = ["email", "phone", "domain", "organization_id"];

export default function AddSuppressionEntryModal({ open, onClose, onSaved }: AddSuppressionEntryModalProps) {
    const [entryType, setEntryType] = useState<SuppressionEntryType>("email");
    const [value, setValue] = useState("");
    const [reason, setReason] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const createEntry = useCreateSuppressionEntry();
    const { t } = useT();
    const { types, form: text } = t.compliance.suppression;

    useEffect(() => {
        if (open) {
            setEntryType("email");
            setValue("");
            setReason("");
        }
    }, [open]);

    const handleSubmit = async () => {
        if (!value.trim()) {
            notify.warning(t.compliance.validation, { description: text.valueRequired });
            return;
        }
        setIsLoading(true);
        try {
            await createEntry.mutateAsync({
                entry_type: entryType,
                value: value.trim(),
                reason: reason.trim() || undefined,
            });
            notify.success(text.saved, { description: text.savedDescription });
            onSaved?.();
            onClose();
        } catch (error: any) {
            notify.error(t.compliance.error, { description: handleError(error, "Add Suppression Entry") });
        } finally {
            setIsLoading(false);
        }
    };

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200"
            onClick={onClose}
        >
            <div
                className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto flex flex-col animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="p-6 border-b border-gray-100">
                    <h2 className="text-xl font-bold text-gray-900">{text.title}</h2>
                    <p className="mt-1 text-sm text-gray-500">{text.subtitle}</p>
                </div>

                <div className="p-6 space-y-4">
                    <AppSelect
                        label={t.compliance.type}
                        value={entryType}
                        onChange={(e) => setEntryType(e.target.value as SuppressionEntryType)}
                        options={ENTRY_TYPES.map((value) => ({ value, label: types[value] }))}
                    />

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                            {text.value} <span className="text-red-500">*</span>
                        </label>
                        <AppInput
                            isBgWhite
                            fullWidth
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            placeholder={text.placeholders[entryType]}
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">{text.reason}</label>
                        <AppInput
                            isBgWhite
                            fullWidth
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder={text.reasonPlaceholder}
                        />
                    </div>
                </div>

                <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                    <AppButton onClick={onClose} variantStyle="outline" color="gray">
                        {t.common.confirm.cancel}
                    </AppButton>
                    <AppButton onClick={handleSubmit} disabled={isLoading} variantStyle="primary">
                        {isLoading ? <Loader2 className="animate-spin" /> : text.submit}
                    </AppButton>
                </div>
            </div>
        </div>
    );
}
