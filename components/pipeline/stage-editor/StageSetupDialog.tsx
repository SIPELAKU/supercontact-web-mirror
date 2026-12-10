"use client";

// First setup of a company with no stages. Step 1: Default or Customize.
// Step 2 (Customize): the editor on the six defaults, then Create Pipeline.

import { useEffect, useState } from "react";
import { useMediaQuery, useTheme } from "@mui/material";
import { Check, SlidersHorizontal } from "lucide-react";
import { AppDialog } from "@/components/ui/app-dialog";
import { AppButton } from "@/components/ui/app-button";
import { useConfirmationPopup } from "@/components/ui/confirmation-popup";
import { notify } from "@/lib/notifications";
import { useSetupPipelineStages } from "@/lib/hooks/usePipelineStages";
import StageEditor from "./StageEditor";
import StagePreview from "./StagePreview";
import { DEFAULT_STAGES, defaultDraftRows } from "./stageRules";
import { useStageDraft } from "./useStageDraft";
import { useT } from "@/lib/hooks/useT";

interface StageSetupDialogProps {
  open: boolean;
  onClose: () => void;
  /** The stages were created: reload the board. */
  onDone: () => void;
}

const defaultPreview = DEFAULT_STAGES.map((stage) => ({ key: stage.name, name: stage.name, color: stage.color }));

export default function StageSetupDialog({ open, onClose, onDone }: StageSetupDialogProps) {
  const { t } = useT();
  const text = t.stageEditor;
  const [step, setStep] = useState<"choose" | "customize">("choose");
  const draft = useStageDraft(defaultDraftRows());
  const setup = useSetupPipelineStages();
  const { confirm, confirmationPopup } = useConfirmationPopup();
  const theme = useTheme();
  const narrow = useMediaQuery(theme.breakpoints.down("sm"));
  const { reset } = draft;

  // Each opening starts from the beginning.
  useEffect(() => {
    if (open) {
      setStep("choose");
      reset(defaultDraftRows());
    }
  }, [open, reset]);

  const busy = setup.isPending;
  // The Customize copy differs from the defaults: closing asks first.
  const edited = step === "customize" && draft.isDirty;

  const requestClose = () => {
    if (busy) return;
    if (!edited) return onClose();
    confirm({
      title: text.discard.title,
      description: text.discard.setup,
      variant: "discard",
      onConfirm: onClose,
    });
  };

  const finish = () => {
    notify.success(text.setup.ready);
    onDone();
    onClose();
  };

  const useDefault = async () => {
    try {
      await setup.mutateAsync({ mode: "default" });
      finish();
    } catch (error) {
      notify.error(error instanceof Error ? error.message : text.setup.failed);
    }
  };

  const createCustom = async () => {
    if (!draft.checkBeforeSave()) return;
    try {
      await setup.mutateAsync({
        mode: "custom",
        // A stage added here has no outcome: the API makes it open.
        stages: draft.rows.map((row) => ({
          ...(row.key.startsWith("default-") ? { outcome: row.outcome } : {}),
          name: row.name.trim(),
          color: row.color,
        })),
      });
      finish();
    } catch (error) {
      notify.error(error instanceof Error ? error.message : text.setup.failed);
    }
  };

  return (
    <AppDialog
      open={open}
      onClose={requestClose}
      title={step === "choose" ? text.setup.title : text.setup.customizeTitle}
      description={
        step === "choose"
          ? text.setup.chooseDescription
          : text.setup.customizeDescription
      }
      maxWidth="md"
      fullScreen={narrow}
      actions={
        step === "customize" ? (
          <>
            <AppButton variantStyle="outline" onClick={() => setStep("choose")} disabled={busy}>
              {text.setup.back}
            </AppButton>
            <AppButton onClick={createCustom} isLoading={busy} disabled={busy}>
              {text.setup.create}
            </AppButton>
          </>
        ) : undefined
      }
    >
      {step === "choose" ? (
        <div className="grid gap-4 md:grid-cols-2">
          <section className="flex flex-col gap-4 rounded-2xl border border-gray-200 p-5">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-light text-brand">
                <Check className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-semibold text-gray-900">{text.setup.defaultTitle}</h3>
                <p className="text-sm text-gray-500">{text.setup.defaultDescription}</p>
              </div>
            </div>
            <StagePreview stages={defaultPreview} />
            <AppButton onClick={useDefault} isLoading={busy} disabled={busy} className="mt-auto">
              {text.setup.useDefault}
            </AppButton>
          </section>
          <section className="flex flex-col gap-4 rounded-2xl border border-gray-200 p-5">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-light text-brand">
                <SlidersHorizontal className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-semibold text-gray-900">{text.setup.customizeCard}</h3>
                <p className="text-sm text-gray-500">{text.setup.customizeCardDescription}</p>
              </div>
            </div>
            <ul className="list-disc space-y-1 pl-5 text-sm text-gray-600">
              {text.setup.customizePoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <AppButton variantStyle="outline" onClick={() => setStep("customize")} disabled={busy} className="mt-auto">
              {text.setup.customize}
            </AppButton>
          </section>
        </div>
      ) : (
        <StageEditor mode="setup" draft={draft} saving={busy} />
      )}
      {confirmationPopup}
    </AppDialog>
  );
}
