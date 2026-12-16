"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { AppInput } from "@/components/ui/app-input";
import { AppButton } from "@/components/ui/app-button";
import { AppSelect } from "@/components/ui/app-select";
import { useCreateDsrRequest } from "@/lib/hooks/useCompliance";
import { notify } from "@/lib/notifications";
import { handleError } from "@/lib/utils/errorHandler";
import { DsrRequestType } from "@/lib/types/compliance";
import { useT } from "@/lib/hooks/useT";

interface CreateDsrRequestModalProps {
    open: boolean;
    onClose: () => void;
}

const REQUEST_TYPES: DsrRequestType[] = ["access", "deletion", "correction"];

export default function CreateDsrRequestModal({ open, onClose }: CreateDsrRequestModalProps) {
    const [requestType, setRequestType] = useState<DsrRequestType>("access");
    const [subjectName, setSubjectName] = useState("");
    const [subjectContact, setSubjectContact] = useState("");
    const [details, setDetails] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const createRequest = useCreateDsrRequest();
    const { t } = useT();
    const text = t.compliance.dsr.form;

    useEffect(() => {
        if (open) {
            setRequestType("access");
            setSubjectName("");
            setSubjectContact("");
            setDetails("");
        }
    }, [open]);

    const handleSubmit = async () => {
        if (!subjectName.trim() || !subjectContact.trim()) {
            notify.warning(t.compliance.validation, { description: text.required });
            return;
        }
        setIsLoading(true);
        try {
            await createRequest.mutateAsync({
                request_type: requestType,
                subject_name: subjectName.trim(),
                subject_email_or_phone: subjectContact.trim(),
                details: details.trim() || undefined,
            });
            notify.success(text.saved, { description: text.savedDescription });
            onClose();
        } catch (error: any) {
            notify.error(t.compliance.error, { description: handleError(error, "Log DSR Request") });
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
                </div>

                <div className="p-6 space-y-4">
                    <AppSelect
                        label={text.type}
                        value={requestType}
                        onChange={(e) => setRequestType(e.target.value as DsrRequestType)}
                        options={REQUEST_TYPES.map((value) => ({ value, label: text.types[value] }))}
                    />

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                            {text.name} <span className="text-red-500">*</span>
                        </label>
                        <AppInput
                            isBgWhite
                            fullWidth
                            value={subjectName}
                            onChange={(e) => setSubjectName(e.target.value)}
                            placeholder={text.namePlaceholder}
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">
                            {text.contact} <span className="text-red-500">*</span>
                        </label>
                        <AppInput
                            isBgWhite
                            fullWidth
                            value={subjectContact}
                            onChange={(e) => setSubjectContact(e.target.value)}
                            placeholder={text.contactPlaceholder}
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">{text.details}</label>
                        <AppInput
                            isBgWhite
                            fullWidth
                            multiline
                            rows={3}
                            value={details}
                            onChange={(e) => setDetails(e.target.value)}
                            placeholder={text.detailsPlaceholder}
                        />
                    </div>
                </div>

                <div className="p-6 border-t border-gray-100 flex justify-end gap-3">
                    <AppButton onClick={onClose} variantStyle="outline" color="gray">
                        {t.common.confirm.cancel}
                    </AppButton>
                    <AppButton onClick={handleSubmit} disabled={isLoading} variantStyle="primary">
                        {isLoading ? <Loader2 className="animate-spin" /> : t.compliance.dsr.add}
                    </AppButton>
                </div>
            </div>
        </div>
    );
}
