"use client";

import { useEffect, useMemo, useState } from "react";
import { Chip, Switch } from "@mui/material";
import { Info, Plus, Tags, X } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { EmptyState } from "@/components/ui/empty-state";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { richText } from "@/lib/utils/richText";
import { handleError } from "@/lib/utils/errorHandler";
import type { AgentRosterItem, AgentSeatType } from "@/lib/types/agents";
import {
  useAgentSkills,
  useAssignAgentSkill,
  useRemoveAgentSkill,
  useAdminUpdateAgentProfile,
} from "@/lib/hooks/useAgents";

interface AgentManageModalProps {
  /** The agent to manage; null when the modal is closed. Kept in sync with the
   *  live roster by the parent so skill chips refresh after assign/remove. */
  agent: AgentRosterItem | null;
  open: boolean;
  onClose: () => void;
}

/** In the order the seat select shows them. */
const SEATS: AgentSeatType[] = ["full", "light"];

// Manager-only editor for a single agent: licensed seat (full / light), routing
// capacity + transfer opt-in, and skill assignment. Skill changes apply
// immediately (per-chip); the seat/capacity block is saved with its own button.
export default function AgentManageModal({ agent, open, onClose }: AgentManageModalProps) {
  const { t } = useT();
  const agentText = t.ticketSettings.agents;
  const text = agentText.manage;
  const profileText = t.ticketSettings.routing.profile;
  const common = t.ticketSettings.common;
  const { data: skills = [] } = useAgentSkills();
  const assignMutation = useAssignAgentSkill();
  const removeMutation = useRemoveAgentSkill();
  const profileMutation = useAdminUpdateAgentProfile();

  // ---- Seat / capacity / transfers form ----
  const [seatType, setSeatType] = useState<AgentSeatType>("full");
  const [maxConcurrent, setMaxConcurrent] = useState("");
  const [acceptsTransfers, setAcceptsTransfers] = useState(true);

  // ---- Add-skill control ----
  const [skillToAdd, setSkillToAdd] = useState("");

  // Seed the form when the modal opens for an agent (keyed on id so a roster
  // refetch of the same agent doesn't clobber in-progress edits).
  useEffect(() => {
    if (open && agent) {
      setSeatType(agent.seat_type ?? "full");
      setMaxConcurrent(agent.max_concurrent_open != null ? String(agent.max_concurrent_open) : "");
      setAcceptsTransfers(agent.accepts_transfers ?? true);
      setSkillToAdd("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, agent?.id]);

  const assignedSkills = agent?.skills ?? [];
  const assignedIds = useMemo(() => new Set(assignedSkills.map((s) => s.id)), [assignedSkills]);

  // Active skills not yet assigned to this agent.
  const availableSkillOptions = useMemo(
    () => [
      { value: "", label: text.chooseSkill },
      ...skills
        .filter((s) => s.is_active && !assignedIds.has(s.id))
        .map((s) => ({ value: s.id, label: s.name })),
    ],
    [skills, assignedIds, text]
  );

  const closeModal = () => {
    if (profileMutation.isPending) return;
    onClose();
  };

  const handleSaveProfile = async () => {
    if (!agent) return;
    const trimmed = maxConcurrent.trim();
    let maxValue: number | null = null;
    if (trimmed !== "") {
      const parsed = Number(trimmed);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        notify.warning(common.validationTitle, {
          description: profileText.maxConcurrentInvalid,
        });
        return;
      }
      maxValue = parsed;
    }
    try {
      await profileMutation.mutateAsync({
        userId: agent.id,
        data: {
          seat_type: seatType,
          max_concurrent_open: maxValue,
          accepts_transfers: acceptsTransfers,
        },
      });
      notify.success(text.updated);
    } catch (error) {
      notify.error(common.errorTitle, { description: handleError(error, "Update Agent Profile") });
    }
  };

  const handleAddSkill = async () => {
    if (!agent || !skillToAdd) return;
    try {
      await assignMutation.mutateAsync({ userId: agent.id, skillId: skillToAdd });
      notify.success(text.skillAssigned);
      setSkillToAdd("");
    } catch (error) {
      notify.error(common.errorTitle, { description: handleError(error, "Assign Skill") });
    }
  };

  const handleRemoveSkill = async (skillId: string) => {
    if (!agent) return;
    try {
      await removeMutation.mutateAsync({ userId: agent.id, skillId });
      notify.success(text.skillRemoved);
    } catch (error) {
      notify.error(common.errorTitle, { description: handleError(error, "Remove Skill") });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : closeModal())} maxWidth="md">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{agent ? formatText(text.title, { name: agent.fullname }) : text.titleFallback}</DialogTitle>
          {agent && <p className="text-sm text-gray-500">{agent.email}</p>}
        </DialogHeader>

        <div className="space-y-6">
          {/* Seat + capacity + transfers */}
          <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50/60 p-4">
            <p className="text-sm font-semibold text-gray-700">{text.seatAndCapacity}</p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AppSelect
                isBgWhite
                fullWidth
                label={text.seatType}
                value={seatType}
                options={SEATS.map((value) => ({ value, label: agentText.seats[value] }))}
                onChange={(e) => setSeatType(e.target.value as AgentSeatType)}
              />
              <AppInput
                isBgWhite
                fullWidth
                label={profileText.maxConcurrent}
                type="number"
                inputProps={{ min: 1 }}
                placeholder={profileText.maxConcurrentPlaceholder}
                value={maxConcurrent}
                onChange={(e) => setMaxConcurrent(e.target.value)}
                helperText={profileText.maxConcurrentHint}
              />
            </div>

            <div className="flex items-start gap-2 rounded-lg bg-blue-50 p-3 text-xs text-blue-700">
              <Info size={15} className="mt-0.5 shrink-0" />
              <span>
                {richText(text.lightNote, {
                  light: <span className="font-semibold">{agentText.seats.light}</span>,
                })}
              </span>
            </div>

            <label className="flex items-center gap-2 text-sm text-gray-600">
              <Switch
                size="small"
                checked={acceptsTransfers}
                onChange={(e) => setAcceptsTransfers(e.target.checked)}
                inputProps={{ "aria-label": profileText.acceptTransfers }}
              />
              {text.acceptTransfers}
            </label>

            <div className="flex justify-end">
              <AppButton
                onClick={handleSaveProfile}
                disabled={profileMutation.isPending}
                isLoading={profileMutation.isPending}
              >
                {common.saveChanges}
              </AppButton>
            </div>
          </div>

          {/* Skills */}
          <div className="space-y-3">
            <p className="text-sm font-semibold text-gray-700">{agentText.tabs.skills}</p>

            {assignedSkills.length === 0 ? (
              <EmptyState
                icon={Tags}
                title={text.noSkills}
                description={text.noSkillsDescription}
              />
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {assignedSkills.map((s) => (
                  <Chip
                    key={s.id}
                    size="small"
                    label={s.name}
                    onDelete={() => handleRemoveSkill(s.id)}
                    deleteIcon={<X size={14} aria-label={formatText(text.removeSkill, { name: s.name })} />}
                    disabled={removeMutation.isPending}
                    sx={{
                      backgroundColor: "#5479EE1A",
                      color: "#5479EE",
                      fontWeight: 500,
                      "& .MuiChip-deleteIcon": { color: "#5479EE", "&:hover": { color: "#3B5BDB" } },
                    }}
                  />
                ))}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <AppSelect
                  isBgWhite
                  fullWidth
                  label={text.addSkill}
                  value={skillToAdd}
                  options={availableSkillOptions}
                  onChange={(e) => setSkillToAdd(e.target.value as string)}
                />
              </div>
              <AppButton
                onClick={handleAddSkill}
                disabled={!skillToAdd || assignMutation.isPending}
                isLoading={assignMutation.isPending}
                startIcon={<Plus size={16} />}
                className="shrink-0"
              >
                {common.add}
              </AppButton>
            </div>
            {skills.filter((s) => s.is_active).length === 0 && (
              <p className="text-xs text-gray-400">
                {text.noActiveSkills}
              </p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
