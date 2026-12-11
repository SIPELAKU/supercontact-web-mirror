"use client";

import React, { useState } from "react";
import {
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    IconButton,
    Typography,
    Box,
    Checkbox,
    FormControlLabel,
    Stack,
    Divider,
} from "@mui/material";
import { X } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { notify } from "@/lib/notifications";
import { saveAsSubmissions } from "@/lib/api/smart-captures";
import { saveAsContacts } from "@/lib/api/contacts";
import { saveAsSubscribers } from "@/lib/api/email-marketing/subscribers";
import { saveAsRecipients } from "@/lib/api/whatsapp-marketing";
import { useAuth } from "@/lib/context/AuthContext";
import { themed } from "@/lib/constants/theme";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";

// themed(): these light colours as they are, dark ones in dark mode.
const INFO_BG = themed("tint", "#F0F4FF");
const INFO_LINE = themed("line", "#D1DBFF");
const INFO_TEXT = themed("accent", "#4F70DD");

export type SaveAsSourceType = "contact" | "subscriber" | "recipient" | "submission";

interface SaveAsModalProps {
    open: boolean;
    onClose: () => void;
    selectedIds: string[];
    sourceType: SaveAsSourceType;
    onSuccess?: () => void;
    smartCaptureId?: string;
}

export const SaveAsModal: React.FC<SaveAsModalProps> = ({
    open,
    onClose,
    selectedIds,
    sourceType,
    onSuccess,
    smartCaptureId,
}) => {
    const { t } = useT();
    const text = t.saveAs;
    const [targets, setTargets] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const { token } = useAuth();

    const handleToggleTarget = (target: string) => {
        setTargets((prev) =>
            prev.includes(target)
                ? prev.filter((t) => t !== target)
                : [...prev, target]
        );
    };

    const handleSave = async () => {
        if (!token) {
            notify.error(text.login);
            return;
        }
        if (targets.length === 0) {
            notify.error(text.noTarget);
            return;
        }

        setIsLoading(true);
        try {
            if (sourceType === "contact") {
                await saveAsContacts(token, targets, selectedIds);
            } else if (sourceType === "subscriber") {
                await saveAsSubscribers(token, targets, selectedIds);
            } else if (sourceType === "recipient") {
                await saveAsRecipients(token, targets, selectedIds);
            } else if (sourceType === "submission") {
                if (!smartCaptureId) throw new Error("Smart Capture ID is missing");
                await saveAsSubmissions(token, smartCaptureId, targets, selectedIds);
            }

            notify.success(text.saved);
            if (onSuccess) onSuccess();
            onClose();
        } catch (error: any) {
            notify.error(error.message || text.failed);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="xs"
            fullWidth
            PaperProps={{
                sx: { borderRadius: 2, p: 1 },
            }}
        >
            <DialogTitle sx={{ m: 0, p: 2, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <Typography variant="h6" fontWeight={700} color="primary">
                    {text.title}
                </Typography>
                <IconButton onClick={onClose} size="small">
                    <X size={20} />
                </IconButton>
            </DialogTitle>

            <DialogContent dividers={false} sx={{ px: 2, py: 1 }}>
                <Box
                    sx={{
                        mb: 3,
                        p: 2,
                        bgcolor: INFO_BG,
                        borderRadius: 1,
                        border: `1px solid ${INFO_LINE}`,
                    }}
                >
                    <Typography variant="body2" color={INFO_TEXT} sx={{ lineHeight: 1.6 }}>
                        {formatText(text.info, { count: selectedIds.length })}
                    </Typography>
                </Box>

                <Stack spacing={1}>
                    {(["contact", "subscriber", "recipient"] as const)
                        .filter((target) => target !== sourceType)
                        .map((target) => (
                            <Box
                                key={target}
                                onClick={() => handleToggleTarget(target)}
                                sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    p: 1.5,
                                    borderRadius: 1,
                                    border: "1px solid",
                                    borderColor: targets.includes(target) ? themed("accent", "#D1DBFF") : themed("line", "#E5E7EB"),
                                    bgcolor: targets.includes(target) ? INFO_BG : "transparent",
                                    cursor: "pointer",
                                    transition: "all 0.2s",
                                    "&:hover": {
                                        bgcolor: targets.includes(target) ? INFO_BG : themed("raised", "#F9FAFB"),
                                    },
                                }}
                            >
                                <Checkbox
                                    checked={targets.includes(target)}
                                    size="small"
                                    sx={{ p: 0, mr: 2, color: "#4F70DD", "&.Mui-checked": { color: "#4F70DD" } }}
                                />
                                <Typography variant="body1" fontWeight={600}>
                                    {text.targets[target]}
                                </Typography>
                            </Box>
                        ))}
                </Stack>
            </DialogContent>

            <DialogActions sx={{ p: 2, pb: 2, gap: 1 }}>
                <AppButton
                    variantStyle="outline"
                    onClick={onClose}
                    sx={{ flex: 1, borderColor: INFO_LINE, color: INFO_TEXT }}
                >
                    {text.cancel}
                </AppButton>
                <AppButton
                    variantStyle="primary"
                    onClick={handleSave}
                    disabled={isLoading || targets.length === 0}
                    sx={{ flex: 1, bgcolor: "#5479EE", "&:hover": { bgcolor: "#3F66E0" } }}
                >
                    {isLoading ? text.saving : text.save}
                </AppButton>
            </DialogActions>
        </Dialog>
    );
};
