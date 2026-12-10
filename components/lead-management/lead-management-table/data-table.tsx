"use client";

import { useMemo, useState } from "react";
import { Lead } from "@/lib/models/types";
import LeadDetailModal from "../lead-detail-modal";
import { leadColumns, LEAD_SOURCES, LEAD_STATUSES } from "./columns";
import { SuperTable } from "@/components/ui/super-table";
import type { SuperTableState } from "@/components/ui/super-table";
import { EmptyState } from "@/components/ui/empty-state";
import { Target, Trash2 } from "lucide-react";
import { AppButton } from "@/components/ui/app-button";
import { ConfirmationPopup } from "@/components/ui/confirmation-popup";
import { deleteLead } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/context/AuthContext";
import { notify } from "@/lib/notifications";
import { useT } from "@/lib/hooks/useT";
import { formatText } from "@/lib/utils/language";

interface DataTableProps {
  initialData?: Lead[];
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  onRetry?: () => void;
  onStateChange?: (state: SuperTableState) => void;
}

export function DataTable({
  initialData,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onStateChange,
}: DataTableProps) {
  const { getToken } = useAuth();
  const { t, language } = useT();
  const text = t.leads;
  const columns = useMemo(() => leadColumns(text, language), [text, language]);
  const queryClient = useQueryClient();
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Single delete state (mirrors kanban-view's ConfirmationPopup-guarded delete)
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Bulk delete state (mirrors ContactClient's sequential bulk delete)
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<{
    leads: Lead[];
    clearSelection: () => void;
  } | null>(null);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  const data = initialData || [];

  // Distinct channel names across the loaded leads, in first-seen order.
  const salesChannelOptions = Array.from(
    new Set(data.map((lead) => lead.sales_channel?.name).filter((name): name is string => Boolean(name)))
  ).map((name) => ({ value: name, label: name }));

  const openDetail = (lead: Lead) => {
    setSelectedLead(lead);
    setIsDetailModalOpen(true);
  };

  const confirmDeleteLead = async () => {
    if (!leadToDelete) return;
    setIsDeleting(true);
    try {
      const token = await getToken();
      if (!token) throw new Error("No authentication token");
      await deleteLead(token, leadToDelete.id);

      // Refresh the leads data
      queryClient.invalidateQueries({ queryKey: ["leads"] });

      notify.success(text.remove.success, { description: text.remove.deleted });
    } catch (error) {
      console.error("Error deleting lead:", error);
      notify.error(text.remove.error, { description: text.remove.failed });
    } finally {
      setIsDeleting(false);
      setLeadToDelete(null);
    }
  };

  // Sequential per-lead deletes with success/fail counting (no bulk endpoint)
  const performBulkDelete = async () => {
    if (!bulkDeleteTarget) return;
    const { leads: selectedLeads, clearSelection } = bulkDeleteTarget;
    setIsBulkDeleting(true);
    let successCount = 0;
    let failCount = 0;
    const failMessages: string[] = [];

    for (const lead of selectedLeads) {
      try {
        const token = await getToken();
        if (!token) throw new Error("No authentication token");
        await deleteLead(token, lead.id);
        successCount++;
      } catch (err: any) {
        const message = err?.message || text.remove.failedOne;
        failMessages.push(message);
        failCount++;
      }
    }

    setIsBulkDeleting(false);
    setBulkDeleteTarget(null);
    clearSelection();

    if (successCount > 0) {
      notify.success(formatText(text.remove.bulkDeleted, { count: successCount }));
    }
    if (failCount > 0) {
      notify.error(
        failMessages[0]
          ? formatText(text.remove.bulkFailedReason, { count: failCount, reason: failMessages[0] })
          : formatText(text.remove.bulkFailed, { count: failCount })
      );
    }

    queryClient.invalidateQueries({ queryKey: ["leads"] });
  };

  return (
    <div className="w-full">
      <SuperTable
        tableId="leads-table"
        urlKey=""
        data={data}
        columns={columns}
        isLoading={isLoading}
        isError={isError}
        errorMessage={errorMessage}
        onRetry={onRetry}
        renderEmptyState={() => (
          <EmptyState
            icon={Target}
            title={text.table.emptyTitle}
            description={text.table.emptyDescription}
          />
        )}
        entityLabel={text.table.entity}
        searchPlaceholder={text.table.search}
        filters={[
          {
            id: "lead_status",
            label: text.table.filters.status,
            type: "select",
            options: LEAD_STATUSES.map((v) => ({ value: v, label: text.statuses[v] })),
          },
          {
            id: "lead_source",
            label: text.table.filters.source,
            type: "select",
            options: LEAD_SOURCES.map((v) => ({ value: v, label: text.sources[v] })),
          },
          // Phase 3 (spec I6). The options come from the rows on screen, not
          // from a constant: this table filters client-side, so an option the
          // data does not contain would filter to nothing and read as broken.
          ...(salesChannelOptions.length > 0
            ? [
                {
                  id: "sales_channel",
                  label: text.table.filters.channel,
                  type: "select" as const,
                  options: salesChannelOptions,
                },
              ]
            : []),
        ]}
        features={{
          urlSync: true,
          globalFilter: true,
          facetedValues: true,
          sorting: true,
          pagination: true,
          rowSelection: "multi",
          densityToggle: true,
          fullScreenToggle: true,
          export: {
            excel: true,
            csv: true,
          },
        }}
        onStateChange={onStateChange}
        autoResetPageIndex={false}
        onRowClick={(row) => openDetail(row)}
        rowActions={[
          {
            id: "delete",
            label: t.common.actions.delete,
            icon: <Trash2 size={16} />,
            destructive: true,
            onClick: (row) => setLeadToDelete(row),
          },
        ]}
        renderBulkActions={({ selectedRows, clearSelection }) => (
          <div className="flex gap-2 items-center">
            <AppButton
              variantStyle="danger"
              startIcon={<Trash2 size={16} />}
              disabled={isBulkDeleting}
              onClick={() =>
                setBulkDeleteTarget({
                  leads: selectedRows as Lead[],
                  clearSelection,
                })
              }
            >
              {isBulkDeleting
                ? text.table.deleting
                : formatText(text.table.bulkDelete, { count: selectedRows.length })}
            </AppButton>
          </div>
        )}
      />

      {/* Lead Detail Modal */}
      <LeadDetailModal
        open={isDetailModalOpen}
        onOpenChange={setIsDetailModalOpen}
        lead={selectedLead}
      />

      {/* Single Delete Confirmation */}
      <ConfirmationPopup
        isOpen={!!leadToDelete}
        onClose={() => setLeadToDelete(null)}
        onConfirm={confirmDeleteLead}
        title={text.remove.title}
        description={formatText(text.remove.description, {
          name: leadToDelete?.contact?.name ?? text.kanban.unnamed,
        })}
        confirmText={t.common.confirm.delete}
        cancelText={t.common.confirm.cancel}
        variant="danger"
        isLoading={isDeleting}
      />

      {/* Bulk Delete Confirmation */}
      <ConfirmationPopup
        isOpen={!!bulkDeleteTarget}
        onClose={() => setBulkDeleteTarget(null)}
        onConfirm={performBulkDelete}
        title={formatText(text.remove.bulkTitle, { count: bulkDeleteTarget?.leads.length ?? 0 })}
        description={text.remove.bulkDescription}
        confirmText={t.common.confirm.delete}
        cancelText={t.common.confirm.cancel}
        variant="danger"
        isLoading={isBulkDeleting}
      />
    </div>
  );
}
