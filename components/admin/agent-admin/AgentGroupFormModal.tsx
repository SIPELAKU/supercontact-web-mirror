"use client";

import { useEffect, useState } from "react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppTextarea } from "@/components/ui/app-textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { handleError } from "@/lib/utils/errorHandler";
import type { AgentGroup } from "@/lib/types/agents";
import { useCreateAgentGroup, useUpdateAgentGroup } from "@/lib/hooks/useAgents";

interface AgentGroupFormModalProps {
  open: boolean;
  onClose: () => void;
  /** When set, the modal edits this group; otherwise it creates a new one. */
  group: AgentGroup | null;
}

// Create / edit form for an agent group (name + description). Reused for both
// flows: `group === null` -> create, otherwise -> edit.
export default function AgentGroupFormModal({ open, onClose, group }: AgentGroupFormModalProps) {
  const { t } = useT();
  const text = t.ticketSettings.agents.groups;
  const common = t.ticketSettings.common;
  const createMutation = useCreateAgentGroup();
  const updateMutation = useUpdateAgentGroup();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const isSaving = createMutation.isPending || updateMutation.isPending;
  const isEditing = !!group;

  // Sync form fields whenever the modal (re)opens for a given group.
  useEffect(() => {
    if (open) {
      setName(group?.name ?? "");
      setDescription(group?.description ?? "");
    }
  }, [open, group]);

  const closeModal = () => {
    if (isSaving) return;
    onClose();
  };

  const handleSave = async () => {
    if (!name.trim()) {
      notify.warning(common.validationTitle, { description: text.nameRequired });
      return;
    }
    const descriptionValue = description.trim() || null;
    try {
      if (group) {
        await updateMutation.mutateAsync({
          id: group.id,
          data: { name: name.trim(), description: descriptionValue },
        });
        notify.success(text.updated);
      } else {
        await createMutation.mutateAsync({ name: name.trim(), description: descriptionValue ?? undefined });
        notify.success(text.created);
      }
      onClose();
    } catch (error) {
      notify.error(common.errorTitle, {
        description: handleError(error, isEditing ? "Update Agent Group" : "Create Agent Group"),
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : closeModal())} maxWidth="sm">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEditing ? text.editTitle : text.add}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <AppInput
            isBgWhite
            fullWidth
            label={common.name}
            required
            placeholder={text.namePlaceholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <AppTextarea
            isBgWhite
            label={text.description}
            rows={4}
            placeholder={text.descriptionPlaceholder}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <DialogFooter>
          <AppButton variantStyle="outline" color="gray" onClick={closeModal} disabled={isSaving}>
            {common.cancel}
          </AppButton>
          <AppButton onClick={handleSave} disabled={isSaving} isLoading={isSaving}>
            {isEditing ? common.saveChanges : text.add}
          </AppButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
