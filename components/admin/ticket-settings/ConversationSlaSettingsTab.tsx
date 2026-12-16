"use client";

import { useMemo, useState } from "react";
import { Switch } from "@mui/material";
import { Pencil, Plus, Timer, Trash2 } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperTable, MRT_ColumnDef } from "@/components/ui/super-table";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { richText } from "@/lib/utils/richText";
import { handleError } from "@/lib/utils/errorHandler";
import { usePermission } from "@/lib/hooks/usePermission";
import { useBusinessHours } from "@/lib/hooks/useBusinessHours";
import {
  useConversationSlaPolicies,
  useCreateConversationSlaPolicy,
  useUpdateConversationSlaPolicy,
  useDeleteConversationSlaPolicy,
} from "@/lib/hooks/useConversationSla";
import {
  ConversationSlaChannelType,
  ConversationSlaPolicy,
  ConversationPriority,
} from "@/lib/types/omnichannel";
import { slaTargetTime } from "./slaTargetTime";

/** In the order the channel select shows them. Channel names are the same in
 *  both languages. */
const CHANNEL_LABEL: Record<ConversationSlaChannelType, string> = {
  whatsapp: "WhatsApp",
  sms: "SMS",
  email: "Email",
  web_widget: "Web widget",
  messenger: "Messenger",
  instagram: "Instagram",
};

/** In the order the priority select shows them. */
const PRIORITIES: ConversationPriority[] = ["low", "normal", "high", "urgent"];

export default function ConversationSlaSettingsTab() {
  const { t } = useT();
  const text = t.ticketSettings.conversationSla;
  const common = t.ticketSettings.common;
  const slaText = t.ticketSettings.sla;
  const { can } = usePermission();
  const canManage = can("omnichannel:setup");

  const [showInactive, setShowInactive] = useState(false);
  const { data: policies = [], isLoading, isError, refetch } = useConversationSlaPolicies(showInactive);
  const { data: calendarsData } = useBusinessHours();
  const calendars = calendarsData?.data?.data || [];

  const createMutation = useCreateConversationSlaPolicy();
  const updateMutation = useUpdateConversationSlaPolicy();
  const deleteMutation = useDeleteConversationSlaPolicy();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ConversationSlaPolicy | null>(null);
  const [name, setName] = useState("");
  const [channel, setChannel] = useState<ConversationSlaChannelType | "">("");
  const [priority, setPriority] = useState<ConversationPriority | "">("");
  const [firstResponseMinutes, setFirstResponseMinutes] = useState("60");
  const [resolutionMinutes, setResolutionMinutes] = useState("480");
  const [calendarId, setCalendarId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ConversationSlaPolicy | null>(null);

  // "Any" is the empty-string option that maps back to a null column on save.
  const channelOptions = [
    { value: "", label: common.any },
    ...Object.entries(CHANNEL_LABEL).map(([value, label]) => ({ value, label })),
  ];
  const priorityOptions = [
    { value: "", label: common.any },
    ...PRIORITIES.map((value) => ({ value, label: t.workspace.priorities[value] })),
  ];

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const openCreate = () => {
    setEditing(null);
    setName("");
    setChannel("");
    setPriority("");
    setFirstResponseMinutes("60");
    setResolutionMinutes("480");
    setCalendarId("");
    setModalOpen(true);
  };

  const openEdit = (policy: ConversationSlaPolicy) => {
    setEditing(policy);
    setName(policy.name);
    setChannel(policy.channel_type ?? "");
    setPriority(policy.priority ?? "");
    setFirstResponseMinutes(String(policy.first_response_target_minutes));
    setResolutionMinutes(String(policy.resolution_target_minutes));
    setCalendarId(policy.business_hours_calendar_id ?? "");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (isSaving) return;
    setModalOpen(false);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      notify.warning(common.validationTitle, { description: slaText.nameRequired });
      return;
    }
    const firstResponse = Number(firstResponseMinutes);
    const resolution = Number(resolutionMinutes);
    if (!firstResponse || firstResponse <= 0 || !resolution || resolution <= 0) {
      notify.warning(common.validationTitle, {
        description: slaText.targetsInvalid,
      });
      return;
    }
    const payload = {
      name: name.trim(),
      channel_type: channel || null,
      priority: priority || null,
      first_response_target_minutes: firstResponse,
      resolution_target_minutes: resolution,
      business_hours_calendar_id: calendarId || null,
    };
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, data: payload });
        notify.success(slaText.updated);
      } else {
        await createMutation.mutateAsync(payload);
        notify.success(slaText.added);
      }
      setModalOpen(false);
    } catch (error) {
      notify.error(common.errorTitle, {
        description: handleError(error, editing ? "Update SLA Policy" : "Create SLA Policy"),
      });
    }
  };

  const handleToggleActive = (policy: ConversationSlaPolicy) => {
    updateMutation.mutate(
      { id: policy.id, data: { is_active: !policy.is_active } },
      {
        onSuccess: () =>
          notify.success(policy.is_active ? text.deactivated : text.activated),
        onError: (error) => notify.error(common.errorTitle, { description: handleError(error, "Update SLA Policy") }),
      }
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      notify.success(slaText.removed);
      setDeleteTarget(null);
    } catch (error) {
      notify.error(common.errorTitle, { description: handleError(error, "Delete SLA Policy") });
    }
  };

  const columns = useMemo<MRT_ColumnDef<ConversationSlaPolicy>[]>(
    () => [
      {
        accessorKey: "name",
        header: common.name,
        Cell: ({ row }) => (
          <span className={row.original.is_active ? "font-semibold text-gray-800" : "font-semibold text-gray-400"}>
            {row.original.name}
          </span>
        ),
      },
      {
        id: "channel",
        accessorFn: (row) => (row.channel_type ? CHANNEL_LABEL[row.channel_type] : common.any),
        header: text.channel,
      },
      {
        id: "priority",
        accessorFn: (row) => (row.priority ? t.workspace.priorities[row.priority] : common.any),
        header: common.priority,
      },
      {
        id: "first_response",
        accessorFn: (row) => row.first_response_target_minutes,
        header: text.firstResponse,
        Cell: ({ row }) => <>{slaTargetTime(row.original.first_response_target_minutes, slaText)}</>,
      },
      {
        id: "resolution",
        accessorFn: (row) => row.resolution_target_minutes,
        header: text.resolution,
        Cell: ({ row }) => <>{slaTargetTime(row.original.resolution_target_minutes, slaText)}</>,
      },
      {
        id: "business_hours",
        accessorFn: (row) =>
          calendars.find((c) => c.id === row.business_hours_calendar_id)?.name || "24/7",
        header: text.businessHours,
      },
      {
        accessorKey: "is_active",
        header: common.active,
        enableColumnFilter: false,
        Cell: ({ row }) => (
          <span data-st-no-row-click>
            <Switch
              size="small"
              checked={row.original.is_active}
              onChange={() => handleToggleActive(row.original)}
              disabled={!canManage || updateMutation.isPending}
              inputProps={{ "aria-label": formatText(text.toggle, { name: row.original.name }) }}
            />
          </span>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [calendars, canManage, updateMutation.isPending, t]
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <p className="text-sm text-gray-500 max-w-2xl">
          {richText(text.description, { any: <span className="font-medium">{common.any}</span> })}
        </p>
        <div className="flex shrink-0 items-center gap-3">
          <label className="flex items-center gap-1.5 text-sm text-gray-600">
            <Switch
              size="small"
              checked={showInactive}
              onChange={(e) => setShowInactive(e.target.checked)}
              inputProps={{ "aria-label": text.showInactiveSwitch }}
            />
            {text.showInactive}
          </label>
          {canManage && (
            <AppButton onClick={openCreate} startIcon={<Plus size={16} />}>
              {text.add}
            </AppButton>
          )}
        </div>
      </div>

      <SuperTable<ConversationSlaPolicy>
        entityLabel={text.entity}
        searchPlaceholder={text.searchPlaceholder}
        tableId="conversation-sla-policies-table"
        urlKey="convsla"
        columns={columns}
        data={policies}
        isLoading={isLoading}
        isError={isError}
        errorMessage={text.loadFailed}
        onRetry={() => refetch()}
        onRowClick={canManage ? (row) => openEdit(row) : undefined}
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
            icon={Timer}
            title={text.empty}
            description={text.emptyDescription}
          />
        )}
        features={{          urlSync: true,
 columnFilters: false }}
      />

      <Dialog open={modalOpen} onOpenChange={(next) => (next ? undefined : closeModal())} maxWidth="sm">
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? text.editTitle : text.addTitle}</DialogTitle>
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AppSelect
                isBgWhite
                fullWidth
                label={text.channel}
                value={channel}
                options={channelOptions}
                onChange={(e) => setChannel(e.target.value as ConversationSlaChannelType | "")}
              />
              <AppSelect
                isBgWhite
                fullWidth
                label={common.priority}
                value={priority}
                options={priorityOptions}
                onChange={(e) => setPriority(e.target.value as ConversationPriority | "")}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <AppInput
                isBgWhite
                fullWidth
                label={text.firstResponseMinutes}
                required
                type="number"
                inputProps={{ min: 1 }}
                value={firstResponseMinutes}
                onChange={(e) => setFirstResponseMinutes(e.target.value)}
              />
              <AppInput
                isBgWhite
                fullWidth
                label={text.resolutionMinutes}
                required
                type="number"
                inputProps={{ min: 1 }}
                value={resolutionMinutes}
                onChange={(e) => setResolutionMinutes(e.target.value)}
              />
            </div>
            <AppSelect
              isBgWhite
              fullWidth
              label={text.calendar}
              value={calendarId}
              options={[
                { value: "", label: text.noCalendar },
                ...calendars.map((c) => ({ value: c.id, label: c.name })),
              ]}
              onChange={(e) => setCalendarId(e.target.value as string)}
            />
          </div>

          <DialogFooter>
            <AppButton variantStyle="outline" color="gray" onClick={closeModal} disabled={isSaving}>
              {common.cancel}
            </AppButton>
            <AppButton onClick={handleSave} disabled={isSaving} isLoading={isSaving}>
              {editing ? common.saveChanges : text.add}
            </AppButton>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationPopup
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={text.deleteTitle}
        description={formatText(common.deleteDescription, { name: deleteTarget?.name ?? "" })}
        confirmText={common.delete}
        cancelText={common.cancel}
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
