"use client";

import { useEffect, useState } from "react";
import { Switch } from "@mui/material";
import { AppButton } from "@/components/ui/app-button";
import { AppTextarea } from "@/components/ui/app-textarea";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { richText } from "@/lib/utils/richText";
import { useTicketSignature, useSaveTicketSignature } from "@/lib/hooks/useTicketCollab";

export default function SignatureSettingsTab() {
    const { t } = useT();
    const text = t.ticketSettings.signature;
    const { data, isLoading } = useTicketSignature();
    const saveMutation = useSaveTicketSignature();

    const [body, setBody] = useState("");
    const [isActive, setIsActive] = useState(true);
    // Hydrate the form once the saved signature resolves.
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        if (hydrated || isLoading || !data) return;
        setBody(data.body ?? "");
        setIsActive(!!data.is_active);
        setHydrated(true);
    }, [data, isLoading, hydrated]);

    const handleSave = async () => {
        try {
            await saveMutation.mutateAsync({ body: body.trim(), is_active: isActive });
            notify.success(text.saved);
        } catch (error: any) {
            notify.error(t.ticketSettings.common.errorTitle, { description: error?.message || text.saveFailed });
        }
    };

    return (
        <div className="space-y-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">
                {richText(text.description, { control: <span className="font-medium">{text.control}</span> })}
            </p>

            {isLoading ? (
                <p className="text-sm text-gray-400">{text.loading}</p>
            ) : (
                <div className="max-w-2xl space-y-4">
                    <AppTextarea
                        isBgWhite
                        label={text.label}
                        rows={5}
                        placeholder={text.placeholder}
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                    />

                    <label className="flex items-center gap-2 text-sm text-gray-700">
                        <Switch
                            size="small"
                            checked={isActive}
                            onChange={(e) => setIsActive(e.target.checked)}
                            inputProps={{ "aria-label": text.activeSwitch }}
                        />
                        {text.active}
                    </label>

                    <div>
                        <AppButton
                            onClick={handleSave}
                            disabled={saveMutation.isPending}
                            isLoading={saveMutation.isPending}
                        >
                            {text.save}
                        </AppButton>
                    </div>
                </div>
            )}
        </div>
    );
}
