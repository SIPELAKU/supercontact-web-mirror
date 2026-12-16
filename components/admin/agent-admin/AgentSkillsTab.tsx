"use client";

import { useMemo, useState } from "react";
import { Switch } from "@mui/material";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperTable, MRT_ColumnDef } from "@/components/ui/super-table";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { richText } from "@/lib/utils/richText";
import { handleError } from "@/lib/utils/errorHandler";
import type { AgentSkill } from "@/lib/types/agents";
import {
  useAgentSkills,
  useUpdateAgentSkill,
  useDeleteAgentSkill,
} from "@/lib/hooks/useAgents";
import AgentSkillFormModal from "./AgentSkillFormModal";

interface AgentSkillsTabProps {
  /** Gates every write control; false = read-only viewer. */
  canManage: boolean;
}

// Company skill vocabulary: list + create/edit/soft-delete. Skills are assigned
// to agents (Roster tab) and can gate conversation queues (Routing settings).
export default function AgentSkillsTab({ canManage }: AgentSkillsTabProps) {
  const { t } = useT();
  const text = t.ticketSettings.agents.skills;
  const common = t.ticketSettings.common;
  const [includeInactive, setIncludeInactive] = useState(false);
  const { data: skills = [], isLoading, isError, refetch } = useAgentSkills(includeInactive);
  const updateMutation = useUpdateAgentSkill();
  const deleteMutation = useDeleteAgentSkill();

  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<AgentSkill | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AgentSkill | null>(null);

  const openCreate = () => {
    setEditTarget(null);
    setFormOpen(true);
  };

  const openEdit = (skill: AgentSkill) => {
    setEditTarget(skill);
    setFormOpen(true);
  };

  const handleToggleActive = (skill: AgentSkill) => {
    updateMutation.mutate(
      { id: skill.id, data: { is_active: !skill.is_active } },
      {
        onSuccess: () => notify.success(skill.is_active ? text.deactivated : text.activated),
        onError: (error) => notify.error(common.errorTitle, { description: handleError(error, "Update Skill") }),
      }
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      notify.success(text.deleted);
      setDeleteTarget(null);
    } catch (error) {
      notify.error(common.errorTitle, { description: handleError(error, "Delete Agent Skill") });
    }
  };

  const columns = useMemo<MRT_ColumnDef<AgentSkill>[]>(
    () => [
      {
        accessorKey: "name",
        header: common.name,
        Cell: ({ row }) => (
          <span
            className={
              row.original.is_active ? "font-semibold text-gray-800" : "font-semibold text-gray-400"
            }
          >
            {row.original.name}
          </span>
        ),
      },
      {
        accessorKey: "is_active",
        header: common.active,
        enableColumnFilter: false,
        Cell: ({ row }) => (
          <Switch
            size="small"
            checked={row.original.is_active}
            onChange={() => handleToggleActive(row.original)}
            disabled={!canManage || updateMutation.isPending}
            inputProps={{ "aria-label": formatText(text.toggle, { name: row.original.name }) }}
          />
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [canManage, updateMutation.isPending, text, common]
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <p className="text-sm text-gray-500 max-w-2xl">
          {richText(text.intro, {
            roster: (
              <span className="font-medium text-gray-700">{t.ticketSettings.agents.tabs.roster}</span>
            ),
            routing: <span className="font-medium text-gray-700">{text.routingSettings}</span>,
          })}
        </p>
        <div className="flex items-center gap-4 shrink-0">
          <label className="flex items-center gap-1.5 text-sm text-gray-600 whitespace-nowrap">
            <Switch
              size="small"
              checked={includeInactive}
              onChange={(e) => setIncludeInactive(e.target.checked)}
              inputProps={{ "aria-label": text.showInactiveSwitch }}
            />
            {t.ticketSettings.routing.showInactive}
          </label>
          {canManage && (
            <AppButton onClick={openCreate} startIcon={<Plus size={16} />} className="shrink-0">
              {text.add}
            </AppButton>
          )}
        </div>
      </div>

      <SuperTable<AgentSkill>
        entityLabel={text.entity}
        searchPlaceholder={text.searchPlaceholder}
        tableId="agent-skills-table"
        urlKey="skills"
        columns={columns}
        data={skills}
        isLoading={isLoading}
        isError={isError}
        errorMessage={text.loadFailed}
        onRetry={() => refetch()}
        rowActions={[
          {
            id: "edit",
            label: common.edit,
            icon: <Pencil size={16} />,
            hidden: () => !canManage,
            onClick: (row) => openEdit(row),
          },
          {
            id: "delete",
            label: common.delete,
            icon: <Trash2 size={16} />,
            hidden: () => !canManage,
            destructive: true,
            onClick: (row) => setDeleteTarget(row),
          },
        ]}
        renderEmptyState={() => (
          <EmptyState
            icon={Tags}
            title={text.empty}
            description={
              canManage ? text.emptyCanManage : text.emptyReadOnly
            }
            action={
              canManage
                ? { label: text.add, onClick: openCreate, icon: <Plus size={16} /> }
                : undefined
            }
          />
        )}
        features={{          urlSync: true,
 columnFilters: false }}
      />

      {/* Create / edit modal - only mounted for managers */}
      {canManage && (
        <AgentSkillFormModal
          open={formOpen}
          onClose={() => setFormOpen(false)}
          skill={editTarget}
        />
      )}

      <ConfirmationPopup
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={text.deleteTitle}
        description={formatText(text.deleteDescription, { name: deleteTarget?.name ?? "" })}
        confirmText={common.delete}
        cancelText={common.cancel}
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
