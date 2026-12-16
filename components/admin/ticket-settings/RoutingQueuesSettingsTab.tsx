"use client";

import { useEffect, useMemo, useState } from "react";
import { Switch } from "@mui/material";
import { ListOrdered, Pencil, Plus, Trash2, Zap } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppSelect } from "@/components/ui/app-select";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperTable, MRT_ColumnDef } from "@/components/ui/super-table";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { richText } from "@/lib/utils/richText";
import { handleError } from "@/lib/utils/errorHandler";
import { usePermission } from "@/lib/hooks/usePermission";
import {
  useAgentGroups,
  useAgentSkills,
  useMyPresence,
  useUpdateMyRoutingProfile,
  useConversationQueues,
  useCreateConversationQueue,
  useUpdateConversationQueue,
  useDeleteConversationQueue,
  useRouteQueueNow,
} from "@/lib/hooks/useAgents";
import type {
  ConversationQueue,
  ConversationQueueChannelType,
  ConversationQueuePriority,
  RoutingStrategy,
} from "@/lib/types/agents";

/** In the order the channel select shows them. Channel names are the same in
 *  both languages. */
const CHANNEL_LABEL: Record<ConversationQueueChannelType, string> = {
  whatsapp: "WhatsApp",
  sms: "SMS",
  email: "Email",
  web_widget: "Web widget",
  messenger: "Messenger",
  instagram: "Instagram",
};

/** In the order the priority select shows them. */
const PRIORITIES: ConversationQueuePriority[] = ["low", "normal", "high", "urgent"];

// Phase 4b auto-assignment strategy (only shown when auto-assign is on).
const STRATEGIES: RoutingStrategy[] = ["round_robin", "load_based"];

// ---------------------------------------------------------------------------
// My routing profile - self-service capacity + transfer opt-in. Available to
// any omnichannel:use holder (the route is already gated to that permission).
// ---------------------------------------------------------------------------
function MyRoutingProfileSection() {
  const { t } = useT();
  const text = t.ticketSettings.routing.profile;
  const common = t.ticketSettings.common;
  const { data: profile, isLoading, isError } = useMyPresence();
  const updateMutation = useUpdateMyRoutingProfile();

  const [maxConcurrent, setMaxConcurrent] = useState("");
  const [acceptsTransfers, setAcceptsTransfers] = useState(true);

  // Seed the form from the loaded profile.
  useEffect(() => {
    if (profile) {
      setMaxConcurrent(profile.max_concurrent_open != null ? String(profile.max_concurrent_open) : "");
      setAcceptsTransfers(profile.accepts_transfers);
    }
  }, [profile]);

  const handleSave = async () => {
    const trimmed = maxConcurrent.trim();
    let maxValue: number | null = null;
    if (trimmed !== "") {
      const parsed = Number(trimmed);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        notify.warning(common.validationTitle, {
          description: text.maxConcurrentInvalid,
        });
        return;
      }
      maxValue = parsed;
    }
    try {
      await updateMutation.mutateAsync({
        max_concurrent_open: maxValue,
        accepts_transfers: acceptsTransfers,
      });
      notify.success(text.saved);
    } catch (error) {
      notify.error(common.errorTitle, { description: handleError(error, "Update Routing Profile") });
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-5">
      <div>
        <h2 className="text-base font-semibold text-gray-900">{text.title}</h2>
        <p className="mt-1 max-w-2xl text-sm text-gray-500">
          {text.description}
        </p>
      </div>

      {isError ? (
        <p className="text-sm text-red-500">{text.loadFailed}</p>
      ) : (
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="w-full sm:w-56">
              <AppInput
                isBgWhite
                fullWidth
                label={text.maxConcurrent}
                type="number"
                inputProps={{ min: 1 }}
                placeholder={text.maxConcurrentPlaceholder}
                value={maxConcurrent}
                disabled={isLoading}
                onChange={(e) => setMaxConcurrent(e.target.value)}
                helperText={text.maxConcurrentHint}
              />
            </div>
            <label className="flex items-center gap-2 pb-2 text-sm text-gray-600">
              <Switch
                size="small"
                checked={acceptsTransfers}
                disabled={isLoading}
                onChange={(e) => setAcceptsTransfers(e.target.checked)}
                inputProps={{ "aria-label": text.acceptTransfers }}
              />
              {text.acceptTransfers}
            </label>
          </div>
          <AppButton
            onClick={handleSave}
            disabled={isLoading || updateMutation.isPending}
            isLoading={updateMutation.isPending}
            className="shrink-0"
          >
            {text.save}
          </AppButton>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Conversation queues - admin CRUD. Listing needs omnichannel:use (route gate);
// write actions are gated in-UI by omnichannel:setup.
// ---------------------------------------------------------------------------
export default function RoutingQueuesSettingsTab() {
  const { t } = useT();
  const text = t.ticketSettings.routing;
  const common = t.ticketSettings.common;
  const { can } = usePermission();
  const canManage = can("omnichannel:setup");

  const [showInactive, setShowInactive] = useState(false);
  const { data: queues = [], isLoading, isError, refetch } = useConversationQueues(showInactive);
  const { data: groups = [] } = useAgentGroups();
  // Include inactive skills so a queue that still references a retired skill can
  // resolve its label in the table and the edit form.
  const { data: skills = [] } = useAgentSkills(true);

  const groupsById = useMemo(() => {
    const map = new Map<string, string>();
    groups.forEach((g) => map.set(g.id, g.name));
    return map;
  }, [groups]);

  const skillsById = useMemo(() => {
    const map = new Map<string, string>();
    skills.forEach((s) => map.set(s.id, s.name));
    return map;
  }, [skills]);

  const createMutation = useCreateConversationQueue();
  const updateMutation = useUpdateConversationQueue();
  const deleteMutation = useDeleteConversationQueue();
  const routeNowMutation = useRouteQueueNow();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ConversationQueue | null>(null);
  const [name, setName] = useState("");
  const [groupId, setGroupId] = useState("");
  const [channel, setChannel] = useState<ConversationQueueChannelType | "">("");
  const [priority, setPriority] = useState<ConversationQueuePriority | "">("");
  const [position, setPosition] = useState("0");
  const [autoRoute, setAutoRoute] = useState(false);
  const [routingStrategy, setRoutingStrategy] = useState<RoutingStrategy>("round_robin");
  const [requiredSkillId, setRequiredSkillId] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ConversationQueue | null>(null);
  // Which queue row is currently being routed (drives the per-row spinner state).
  const [routingId, setRoutingId] = useState<string | null>(null);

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
    setGroupId("");
    setChannel("");
    setPriority("");
    setPosition(String(queues.length));
    setAutoRoute(false);
    setRoutingStrategy("round_robin");
    setRequiredSkillId("");
    setModalOpen(true);
  };

  const openEdit = (queue: ConversationQueue) => {
    setEditing(queue);
    setName(queue.name);
    setGroupId(queue.group_id ?? "");
    setChannel(queue.channel_type ?? "");
    setPriority(queue.priority ?? "");
    setPosition(String(queue.position));
    setAutoRoute(queue.auto_route);
    setRoutingStrategy(queue.routing_strategy);
    setRequiredSkillId(queue.required_skill_id ?? "");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (isSaving) return;
    setModalOpen(false);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      notify.warning(common.validationTitle, { description: text.nameRequired });
      return;
    }
    const positionValue = Number(position);
    if (!Number.isInteger(positionValue) || positionValue < 0) {
      notify.warning(common.validationTitle, {
        description: text.positionInvalid,
      });
      return;
    }
    const payload = {
      name: name.trim(),
      group_id: groupId || null,
      channel_type: channel || null,
      priority: priority || null,
      position: positionValue,
      auto_route: autoRoute,
      routing_strategy: routingStrategy,
      required_skill_id: requiredSkillId || null,
    };
    try {
      if (editing) {
        await updateMutation.mutateAsync({ id: editing.id, data: payload });
        notify.success(text.updated);
      } else {
        await createMutation.mutateAsync(payload);
        notify.success(text.added);
      }
      setModalOpen(false);
    } catch (error) {
      notify.error(common.errorTitle, {
        description: handleError(error, editing ? "Update Queue" : "Create Queue"),
      });
    }
  };

  const handleToggleActive = (queue: ConversationQueue) => {
    updateMutation.mutate(
      { id: queue.id, data: { is_active: !queue.is_active } },
      {
        onSuccess: () => notify.success(queue.is_active ? text.deactivated : text.activated),
        onError: (error) => notify.error(common.errorTitle, { description: handleError(error, "Update Queue") }),
      }
    );
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      notify.success(text.removed);
      setDeleteTarget(null);
    } catch (error) {
      notify.error(common.errorTitle, { description: handleError(error, "Delete Queue") });
    }
  };

  // Phase 4b: run the auto-assignment sweep for a single queue immediately.
  const handleRouteNow = (queue: ConversationQueue) => {
    setRoutingId(queue.id);
    routeNowMutation.mutate(queue.id, {
      onSuccess: ({ assigned }) => {
        if (assigned > 0) {
          notify.success(formatText(text.routed, { count: assigned }));
        } else {
          notify.info(text.nothingToRoute, {
            description: text.nothingToRouteDescription,
          });
        }
      },
      onError: (error) => notify.error(common.errorTitle, { description: handleError(error, "Route Now") }),
      onSettled: () => setRoutingId(null),
    });
  };

  const columns = useMemo<MRT_ColumnDef<ConversationQueue>[]>(
    () => [
      {
        accessorKey: "name",
        header: common.name,
        Cell: ({ row }) => (
          <span
            className={row.original.is_active ? "font-semibold text-gray-800" : "font-semibold text-gray-400"}
          >
            {row.original.name}
          </span>
        ),
      },
      {
        id: "group",
        accessorFn: (row) => (row.group_id ? groupsById.get(row.group_id) ?? text.group : text.anyAgent),
        header: text.group,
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
        id: "required_skill",
        accessorFn: (row) =>
          row.required_skill_id ? skillsById.get(row.required_skill_id) ?? text.unknownSkill : "—",
        header: text.requiredSkill,
        Cell: ({ row }) =>
          row.original.required_skill_id ? (
            <span className="text-gray-700">
              {skillsById.get(row.original.required_skill_id) ?? text.unknownSkill}
            </span>
          ) : (
            <span className="text-gray-300">—</span>
          ),
      },
      {
        id: "auto",
        accessorFn: (row) => (row.auto_route ? text.strategyBadges[row.routing_strategy] : text.autoOff),
        header: text.auto,
        Cell: ({ row }) =>
          row.original.auto_route ? (
            <Badge variant="secondary" className="font-medium">
              {text.strategyBadges[row.original.routing_strategy]}
            </Badge>
          ) : (
            <Badge variant="outline" className="font-medium text-gray-400">
              {text.autoOff}
            </Badge>
          ),
      },
      {
        accessorKey: "position",
        header: text.position,
        Cell: ({ cell }) => <span className="tabular-nums text-gray-700">{cell.getValue<number>()}</span>,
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
    [groupsById, skillsById, canManage, updateMutation.isPending, t]
  );

  const groupSelectOptions = useMemo(
    () => [
      { value: "", label: text.anyAgent },
      ...groups.map((g) => ({ value: g.id, label: g.name })),
    ],
    [groups, text]
  );

  // "None" plus every active skill; keep an already-selected inactive skill in
  // the list so editing a queue that requires a retired skill still shows it.
  const skillSelectOptions = useMemo(() => {
    const opts: { value: string; label: string }[] = [{ value: "", label: text.noSkill }];
    const seen = new Set<string>();
    skills.forEach((s) => {
      if (s.is_active) {
        opts.push({ value: s.id, label: s.name });
        seen.add(s.id);
      }
    });
    if (requiredSkillId && !seen.has(requiredSkillId)) {
      const selected = skills.find((s) => s.id === requiredSkillId);
      if (selected) opts.push({ value: selected.id, label: formatText(text.inactiveSkill, { name: selected.name }) });
    }
    return opts;
  }, [skills, requiredSkillId, text]);

  return (
    <div className="space-y-4">
      <MyRoutingProfileSection />

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <p className="text-sm text-gray-500 max-w-2xl">
            {richText(text.intro, {
              claimNext: <span className="font-medium">{t.workspace.claim.claim}</span>,
              any: <span className="font-medium">{common.any}</span>,
            })}
          </p>
          <div className="flex shrink-0 items-center gap-3">
            <label className="flex items-center gap-1.5 text-sm text-gray-600 whitespace-nowrap">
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

        <SuperTable<ConversationQueue>
          entityLabel={text.entity}
          searchPlaceholder={text.searchPlaceholder}
          tableId="conversation-queues-table"
          urlKey="queues"
          columns={columns}
          data={queues}
          isLoading={isLoading}
          isError={isError}
          errorMessage={text.loadFailed}
          onRetry={() => refetch()}
          onRowClick={canManage ? (row) => openEdit(row) : undefined}
          rowActions={[
            {
              id: "route-now",
              label: text.routeNow,
              icon: <Zap size={16} />,
              hidden: () => !canManage,
              // A string disables AND explains, in place of the old title on a
              // disabled button nobody could focus.
              disabled: (row) => (row.is_active ? false : text.routeInactive),
              isLoading: (row) => routeNowMutation.isPending && routingId === row.id,
              onClick: (row) => handleRouteNow(row),
            },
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
              icon={ListOrdered}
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
      </div>

      {canManage && (
        <Dialog open={modalOpen} onOpenChange={(next) => (next ? undefined : closeModal())} maxWidth="sm">
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? text.editTitle : text.add}</DialogTitle>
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
              <AppSelect
                isBgWhite
                fullWidth
                label={text.group}
                value={groupId}
                options={groupSelectOptions}
                onChange={(e) => setGroupId(e.target.value as string)}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <AppSelect
                  isBgWhite
                  fullWidth
                  label={text.channel}
                  value={channel}
                  options={channelOptions}
                  onChange={(e) => setChannel(e.target.value as ConversationQueueChannelType | "")}
                />
                <AppSelect
                  isBgWhite
                  fullWidth
                  label={common.priority}
                  value={priority}
                  options={priorityOptions}
                  onChange={(e) => setPriority(e.target.value as ConversationQueuePriority | "")}
                />
              </div>
              <div>
                <AppSelect
                  isBgWhite
                  fullWidth
                  label={text.requiredSkill}
                  value={requiredSkillId}
                  options={skillSelectOptions}
                  onChange={(e) => setRequiredSkillId(e.target.value as string)}
                />
                <p className="mt-1.5 text-xs text-gray-500">
                  {text.requiredSkillHint}
                </p>
              </div>
              <AppInput
                isBgWhite
                fullWidth
                label={text.position}
                type="number"
                inputProps={{ min: 0 }}
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                helperText={text.positionHint}
              />

              <div className="space-y-3 rounded-xl border border-gray-200 bg-gray-50/70 p-4">
                <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                  <Switch
                    size="small"
                    checked={autoRoute}
                    onChange={(e) => setAutoRoute(e.target.checked)}
                    inputProps={{ "aria-label": text.autoAssignSwitch }}
                  />
                  {text.autoAssign}
                </label>
                <p className="text-xs text-gray-500">
                  {text.autoAssignHint}
                </p>
                {autoRoute && (
                  <AppSelect
                    isBgWhite
                    fullWidth
                    label={text.strategy}
                    value={routingStrategy}
                    options={STRATEGIES.map((value) => ({ value, label: text.strategies[value] }))}
                    onChange={(e) => setRoutingStrategy(e.target.value as RoutingStrategy)}
                  />
                )}
              </div>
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
