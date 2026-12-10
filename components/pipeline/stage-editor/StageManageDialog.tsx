"use client";

// The gear dialog (mode "manage": every stage) and Edit from a column's menu
// (mode "single": one stage). The logic is useStageManager, shared with the
// Settings › Sales › Pipeline Stages page, which shows the same editor
// without a dialog.

import { useMediaQuery, useTheme } from "@mui/material";
import { AppDialog } from "@/components/ui/app-dialog";
import { AppButton } from "@/components/ui/app-button";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import StageEditor from "./StageEditor";
import { StageEditorLoadState } from "./StageEditorLoadState";
import { useStageManager } from "./useStageManager";
import { useT } from "@/lib/hooks/useT";

interface StageManageDialogProps {
  open: boolean;
  mode: "manage" | "single";
  /** single: the stage to edit. */
  stageId?: string | null;
  onClose: () => void;
  /** Something was saved: reload the board. */
  onSaved: () => void;
}

export default function StageManageDialog({ open, mode, stageId, onClose, onSaved }: StageManageDialogProps) {
  const { t } = useT();
  const text = t.stageEditor;
  const manager = useStageManager({ active: open, onSaved });
  const { draft, isDirty, saving, loading, loadError } = manager;
  const { confirm, confirmationPopup } = useConfirmationPopup();
  const theme = useTheme();
  const narrow = useMediaQuery(theme.breakpoints.down("sm"));

  const requestClose = () => {
    if (saving) return;
    if (!isDirty) return onClose();
    confirm({
      title: text.discard.title,
      description: text.discard.changes,
      variant: "discard",
      onConfirm: onClose,
    });
  };

  const single = mode === "single";
  const save = async () => {
    if (await manager.save(single ? text.manage.stageSaved : text.manage.stagesSaved)) onClose();
  };
  const singleRow = single ? draft.rows.find((row) => row.id === stageId) : undefined;

  return (
    <AppDialog
      open={open}
      onClose={requestClose}
      title={single ? text.manage.editTitle : text.manage.title}
      description={
        single
          ? undefined
          : text.manage.description
      }
      maxWidth={single ? "sm" : "md"}
      fullScreen={narrow}
      actions={
        <>
          <AppButton variantStyle="outline" onClick={requestClose} disabled={saving}>
            {text.manage.cancel}
          </AppButton>
          <AppButton onClick={save} isLoading={saving} disabled={saving || loading || !isDirty}>
            {text.manage.save}
          </AppButton>
        </>
      }
    >
      {loading || loadError ? (
        <StageEditorLoadState loading={loading} error={loadError} onRetry={() => manager.refetch()} />
      ) : (
        <StageEditor
          mode={mode}
          draft={draft}
          stageKey={singleRow?.key}
          showInactive={manager.showInactive}
          onShowInactiveChange={manager.setShowInactive}
          onToggleActive={manager.toggleActive}
          togglingKey={manager.togglingKey}
          saving={saving}
        />
      )}
      {confirmationPopup}
    </AppDialog>
  );
}
