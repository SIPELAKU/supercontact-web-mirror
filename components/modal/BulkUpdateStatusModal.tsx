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
  Radio,
  RadioGroup,
  FormControlLabel,
  FormControl,
} from "@mui/material";
import { X } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { notify } from "@/lib/notifications";
import { useUpdateSmartCaptureStatus } from "@/lib/hooks/useSmartCaptures";
import { SETTABLE_STATUSES, type SettableStatus } from "@/components/smart-capture/magnetRules";
import { darkTint, themed } from "@/lib/constants/theme";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { richText } from "@/lib/utils/richText";

/** Each status the API accepts, with its colours. */
const STATUS_COLORS: Record<SettableStatus, { color: string; bg: string }> = {
  Active: { color: "#16A34A", bg: "#DCFCE7" },
  Inactive: { color: "#EF4444", bg: "#FEE2E2" },
};

interface BulkUpdateStatusModalProps {
  open: boolean;
  onClose: () => void;
  selectedIds: string[];
  onSuccess?: () => void;
}

export const BulkUpdateStatusModal: React.FC<BulkUpdateStatusModalProps> = ({
  open,
  onClose,
  selectedIds,
  onSuccess,
}) => {
  const [selectedStatus, setSelectedStatus] = useState<SettableStatus>("Active");
  const { mutate, isPending } = useUpdateSmartCaptureStatus();
  const { t } = useT();
  const text = t.smartCapture.statusDialog;

  const handleUpdate = () => {
    if (selectedIds.length === 0) {
      notify.error(text.noneSelected);
      return;
    }

    mutate(
      { ids: selectedIds, status: selectedStatus },
      {
        onSuccess: () => {
          notify.success(formatText(text.updated, { count: selectedIds.length }));
          if (onSuccess) onSuccess();
          onClose();
        },
        onError: (err: any) => {
          notify.error(err.message || t.smartCapture.errorUpdateStatus);
        },
      }
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 3, p: 1 },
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

      <DialogContent sx={{ px: 2, py: 1 }}>
        <Box
          sx={{
            mb: 3,
            p: 2,
            bgcolor: themed("tint", "#F0F4FF"),
            borderRadius: 2,
            border: `1px solid ${themed("line", "#D1DBFF")}`,
          }}
        >
          <Typography variant="body2" color={themed("accent", "#4F70DD")} sx={{ lineHeight: 1.6 }}>
            {richText(text.info, { count: <strong>{selectedIds.length}</strong> })}
          </Typography>
        </Box>

        <FormControl component="fieldset" fullWidth>
          <RadioGroup
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value as SettableStatus)}
          >
            {SETTABLE_STATUSES.map((value) => ({ value, label: text.statuses[value], ...STATUS_COLORS[value] })).map((option) => (
              <Box
                key={option.value}
                onClick={() => setSelectedStatus(option.value)}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  p: 1.5,
                  mb: 1,
                  borderRadius: 2,
                  border: "1px solid",
                  borderColor: selectedStatus === option.value ? option.color : themed("line", "#E5E7EB"),
                  bgcolor: selectedStatus === option.value ? option.bg : "transparent",
                  cursor: "pointer",
                  transition: "all 0.2s",
                  "&:hover": {
                    bgcolor: selectedStatus === option.value ? option.bg : themed("raised", "#F9FAFB"),
                  },
                  // The picked option's pastel glows on a dark dialog: a faint tint of its colour.
                  ...(selectedStatus === option.value && {
                    ".dark &, .dark &:hover": { bgcolor: darkTint(option.color) },
                  }),
                }}
              >
                <FormControlLabel
                  value={option.value}
                  control={
                    <Radio
                      size="small"
                      sx={{
                        color: option.color,
                        "&.Mui-checked": { color: option.color },
                      }}
                    />
                  }
                  label={
                    <Typography variant="body1" fontWeight={600}>
                      {option.label}
                    </Typography>
                  }
                  sx={{ width: "100%", m: 0 }}
                />
              </Box>
            ))}
          </RadioGroup>
        </FormControl>
      </DialogContent>

      <DialogActions sx={{ p: 2, pb: 2, gap: 1 }}>
        <AppButton
          variantStyle="outline"
          onClick={onClose}
          sx={{ flex: 1, borderRadius: 2 }}
        >
          {text.cancel}
        </AppButton>
        <AppButton
          variantStyle="primary"
          onClick={handleUpdate}
          disabled={isPending}
          sx={{ flex: 1, borderRadius: 2 }}
        >
          {isPending ? t.smartCapture.updating : text.submit}
        </AppButton>
      </DialogActions>
    </Dialog>
  );
};
