"use client";

import { useMemo, useState } from "react";
import { Switch } from "@mui/material";
import { MessageSquareText, Pencil, Plus, Trash2 } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { AppInput } from "@/components/ui/app-input";
import { AppTextarea } from "@/components/ui/app-textarea";
import { EmptyState } from "@/components/ui/empty-state";
import { SuperTable, MRT_ColumnDef } from "@/components/ui/super-table";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";
import { richText } from "@/lib/utils/richText";
import { handleError } from "@/lib/utils/errorHandler";
import { CannedReply } from "@/lib/types/omnichannel";
import {
  useCannedReplies,
  useCreateCannedReply,
  useUpdateCannedReply,
  useDeleteCannedReply,
} from "@/lib/hooks/useOmnichannel";

export default function CannedRepliesSettingsTab() {
  const { t } = useT();
  const text = t.ticketSettings.cannedReplies;
  const common = t.ticketSettings.common;
  // Full listing (active + inactive) for management.
  const { data: replies = [], isLoading, isError, refetch } = useCannedReplies(true);
  const createMutation = useCreateCannedReply();
  const updateMutation = useUpdateCannedReply();
  const deleteMutation = useDeleteCannedReply();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CannedReply | null>(null);
  const [title, setTitle] = useState("");
  const [shortcut, setShortcut] = useState("");
  const [body, setBody] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<CannedReply | null>(null);

  const isSaving = createMutation.isPending || updateMutation.isPending;

  const openCreate = () => {
    setEditing(null);
    setTitle("");
    setShortcut("");
    setBody("");
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (reply: CannedReply) => {
    setEditing(reply);
    setTitle(reply.title);
    setShortcut(reply.shortcut ?? "");
    setBody(reply.body);
    setIsActive(reply.is_active);
    setModalOpen(true);
  };

  const closeModal = () => {
    if (isSaving) return;
    setModalOpen(false);
  };

  const handleSave = async () => {
    if (!title.trim() || !body.trim()) {
      notify.warning(common.validationTitle, { description: text.titleAndBodyRequired });
      return;
    }
    const shortcutValue = shortcut.trim() || null;
    try {
      if (editing) {
        await updateMutation.mutateAsync({
          id: editing.id,
          data: { title: title.trim(), shortcut: shortcutValue, body: body.trim(), is_active: isActive },
        });
        notify.success(text.updated);
      } else {
        await createMutation.mutateAsync({
          title: title.trim(),
          shortcut: shortcutValue,
          body: body.trim(),
          is_active: isActive,
        });
        notify.success(text.added);
      }
      setModalOpen(false);
    } catch (error) {
      notify.error(common.errorTitle, { description: handleError(error, editing ? "Update Canned Reply" : "Create Canned Reply") });
    }
  };

  const handleToggleActive = (reply: CannedReply) => {
    updateMutation.mutate(
      { id: reply.id, data: { is_active: !reply.is_active } },
      {
        onSuccess: () => notify.success(reply.is_active ? text.deactivated : text.activated),
        onError: (error) => notify.error(common.errorTitle, { description: handleError(error, "Update Canned Reply") }),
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
      notify.error(common.errorTitle, { description: handleError(error, "Delete Canned Reply") });
    }
  };

  const columns = useMemo<MRT_ColumnDef<CannedReply>[]>(
    () => [
      {
        accessorKey: "title",
        header: text.title,
        Cell: ({ row }) => (
          <span className={row.original.is_active ? "font-semibold text-gray-800" : "font-semibold text-gray-400"}>
            {row.original.title}
          </span>
        ),
      },
      {
        accessorKey: "shortcut",
        header: text.shortcut,
        Cell: ({ cell }) => {
          const value = cell.getValue<string | null>();
          return value ? (
            <span className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] text-gray-600">
              /{value.replace(/^\//, "")}
            </span>
          ) : (
            <span className="text-gray-300">—</span>
          );
        },
      },
      {
        accessorKey: "body",
        header: text.body,
        Cell: ({ cell }) => (
          <div className="max-w-md truncate text-gray-600" title={cell.getValue<string>()}>
            {cell.getValue<string>()}
          </div>
        ),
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
              disabled={updateMutation.isPending}
              inputProps={{ "aria-label": formatText(text.toggle, { name: row.original.title }) }}
            />
          </span>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [updateMutation.isPending, text, common]
  );

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <p className="text-sm text-gray-500 max-w-2xl">
          {richText(text.description, {
            slash: <code className="bg-gray-100 px-1 rounded">/</code>,
            customerName: <code className="bg-gray-100 px-1 rounded">{"{{customer_name}}"}</code>,
            agentName: <code className="bg-gray-100 px-1 rounded">{"{{agent_name}}"}</code>,
          })}
        </p>
        <AppButton onClick={openCreate} startIcon={<Plus size={16} />} className="shrink-0">
          {text.add}
        </AppButton>
      </div>

      <SuperTable<CannedReply>
        entityLabel={text.entity}
        searchPlaceholder={text.searchPlaceholder}
        tableId="canned-replies-table"
        urlKey="canned"
        columns={columns}
        data={replies}
        isLoading={isLoading}
        isError={isError}
        errorMessage={text.loadFailed}
        onRetry={() => refetch()}
        onRowClick={(row) => openEdit(row)}
        rowActions={[
          {
            id: "edit",
            label: common.edit,
            icon: <Pencil size={16} />,
            onClick: (row) => openEdit(row),
          },
          {
            id: "delete",
            label: common.delete,
            icon: <Trash2 size={16} />,
            destructive: true,
            onClick: (row) => setDeleteTarget(row),
          },
        ]}
        renderEmptyState={() => (
          <EmptyState
            icon={MessageSquareText}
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
            <DialogTitle>{editing ? text.editTitle : text.add}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <AppInput
              isBgWhite
              fullWidth
              label={text.title}
              required
              placeholder={text.titlePlaceholder}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <AppInput
              isBgWhite
              fullWidth
              label={text.shortcut}
              placeholder={text.shortcutPlaceholder}
              value={shortcut}
              onChange={(e) => setShortcut(e.target.value)}
            />
            <AppTextarea
              isBgWhite
              label={text.replyBody}
              required
              rows={5}
              placeholder={text.replyBodyPlaceholder}
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <label className="flex items-center gap-2 text-sm text-gray-700">
              <Switch
                size="small"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                inputProps={{ "aria-label": common.active }}
              />
              {text.active}
            </label>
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
        description={formatText(common.deleteDescription, { name: deleteTarget?.title ?? "" })}
        confirmText={common.delete}
        cancelText={common.cancel}
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
