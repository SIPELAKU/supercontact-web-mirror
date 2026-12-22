"use client";

import {
  ArrowDown,
  ArrowDownLeft,
  ArrowDownRight,
  Check,
  Copy,
  Download,
  Eye,
  MoreVertical,
  Pencil,
  Send,
  ShieldQuestion,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import type { Dictionary } from "@/lib/constants/i18n";
import {
  QUOTATION_STATUSES,
  canDecideApproval,
  canDecideQuotation,
  canReviseQuotation,
  canSendQuotation,
  canSubmitForApproval,
  quotationDeleteBlockedReason,
  quotationEditBlockedReason,
  quotationStatusOptions,
  type QuotationChipColor,
  type QuotationStatusValue,
} from "@/lib/constants/quotation-status";
import { useT } from "@/lib/hooks/useT";
import { QUOTATION_TABLE, type QuotationTourStepId } from "@/lib/tours/quotations";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { FormButtons, FormPanel, HiddenValue, Panel } from "./parts";
import { ExportPreview, FilterPreview, MenuPreview, SortPreview, ViewPreview } from "./TablePreviews";

const EXPORTED = 25;

/** QuotationStatusChip's MUI colours, drawn small. */
const CHIP_COLORS: Record<QuotationChipColor, string> = {
  default: "bg-gray-200 text-gray-800 dark:bg-white/15 dark:text-white",
  primary: "bg-[#5479EE] text-white",
  info: "bg-[#0288D1] text-white dark:bg-[#29B6F6] dark:text-black/85",
  success: "bg-[#2E7D32] text-white dark:bg-[#66BB6A] dark:text-black/85",
  warning: "bg-[#ED6C02] text-white dark:bg-[#FFA726] dark:text-black/85",
  error: "bg-[#EF4444] text-white",
};

const StatusChip = ({ status }: { status: QuotationStatusValue }) => {
  const { statuses } = useT().t.quotations;
  return (
    <span
      className={cn(
        "max-w-full shrink-0 truncate rounded-full px-2 py-[3px] text-[10px] font-medium leading-3",
        CHIP_COLORS[QUOTATION_STATUSES[status].color],
      )}
    >
      {statuses[status]}
    </span>
  );
};

/** The first part of the quotation builder page, with its two main buttons (Batal left out: it does not fit). */
const AddForm = () => {
  const { t } = useT();
  const { client, items, buttons } = t.quotationForm;
  return (
    <FormPanel
      title={t.quotations.breadcrumbBuilder}
      fields={[
        { label: client.name, value: client.searchClient, dropdown: true },
        { label: client.title, value: client.titlePlaceholder },
        { label: client.expiry },
        { label: client.channel, value: client.noChannel, dropdown: true },
        { label: items.product, value: items.pickProduct, dropdown: true },
        { label: items.qty },
      ]}
    >
      <FormButtons labels={[buttons.saveDraft, buttons.sendToCustomer]} className="mt-2.5" />
    </FormPanel>
  );
};

const Filters = () => {
  const { t } = useT();
  const { table, statuses } = t.quotations;
  return (
    <FilterPreview
      groups={[
        {
          label: table.filters.status,
          mark: "radio",
          options: [
            formatText(t.table.anyValue, { label: table.filters.status.toLowerCase() }),
            ...quotationStatusOptions(statuses).map((option) => option.label),
          ],
          on: true,
        },
        { label: table.filters.expiry, mark: "dates" },
      ]}
    />
  );
};

const Sort = () => {
  const { columns } = useT().t.quotations;
  return <SortPreview columns={QUOTATION_TABLE.sortable.map((id) => columns[id])} />;
};

/** Draft → (Menunggu Persetujuan, only for a discount over the limit) → Terkirim → one of three. */
const StatusFlow = () => {
  const arrow = "shrink-0 text-gray-400";
  return (
    <Panel className="flex flex-1 flex-col items-center gap-1 px-3 py-3">
      <StatusChip status="draft" />
      <ArrowDown size={12} className={arrow} />
      <span className="rounded-full border border-dashed border-gray-400 p-[3px]">
        <StatusChip status="pending_approval" />
      </span>
      <ArrowDown size={12} className={arrow} />
      <StatusChip status="sent" />
      <div className="flex gap-10">
        <ArrowDownLeft size={12} className={arrow} />
        <ArrowDown size={12} className={arrow} />
        <ArrowDownRight size={12} className={arrow} />
      </div>
      <div className="flex max-w-full gap-1.5">
        <StatusChip status="accepted" />
        <StatusChip status="rejected" />
        <StatusChip status="expired" />
      </div>
    </Panel>
  );
};

type RowAction = (typeof QUOTATION_TABLE.rowActions)[number];

const ROW_ACTIONS: Record<RowAction, { label: keyof Dictionary["quotations"]["actions"]; icon: React.ElementType }> = {
  view: { label: "view", icon: Eye },
  edit: { label: "edit", icon: Pencil },
  "submit-approval": { label: "submit", icon: ShieldQuestion },
  approve: { label: "approve", icon: Check },
  "reject-approval": { label: "reject", icon: X },
  send: { label: "send", icon: Send },
  revise: { label: "revise", icon: Copy },
  accept: { label: "markAccepted", icon: ThumbsUp },
  reject: { label: "markRejected", icon: ThumbsDown },
  "download-pdf": { label: "downloadPdf", icon: Download },
  delete: { label: "delete", icon: Trash2 },
};

/**
 * What the ⋮ menu of a row in this status shows, by the rules QuotationTable
 * uses (lib/constants/quotation-status.ts). Approve and Reject are for a
 * quotation waiting for approval, so neither menu drawn here has them.
 */
export function rowActionState(id: RowAction, status: QuotationStatusValue): "shown" | "disabled" | "hidden" {
  const showIf = (shown: boolean) => (shown ? "shown" : "hidden");
  switch (id) {
    case "edit":
      return quotationEditBlockedReason(status) ? "disabled" : "shown";
    case "delete":
      return quotationDeleteBlockedReason(status) ? "disabled" : "shown";
    case "submit-approval":
      return showIf(canSubmitForApproval(status));
    case "approve":
    case "reject-approval":
      return showIf(canDecideApproval(status, true, false));
    case "send":
      return showIf(canSendQuotation(status));
    case "revise":
      return showIf(canReviseQuotation(status, false));
    case "accept":
    case "reject":
      return showIf(canDecideQuotation(status));
    case "view":
    case "download-pdf":
      return "shown";
  }
}

export const MENU_STATUSES = ["draft", "sent"] as const satisfies readonly QuotationStatusValue[];

/** The ⋮ menu of a Draft and of a Sent quotation, side by side, each under its status. */
const RowMenus = () => {
  const { actions } = useT().t.quotations;
  return (
    <>
      {MENU_STATUSES.map((status) => (
        <div key={status} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
          <StatusChip status={status} />
          <MenuPreview
            compact
            items={QUOTATION_TABLE.rowActions.flatMap((id) => {
              const state = rowActionState(id, status);
              if (state === "hidden") return [];
              const { label, icon } = ROW_ACTIONS[id];
              return [{ label: actions[label], icon, danger: id === "delete", disabled: state === "disabled" }];
            })}
          />
        </div>
      ))}
    </>
  );
};

const EXAMPLE_ROWS = ["draft", "sent", "accepted"] as const satisfies readonly QuotationStatusValue[];
// The status column is as wide as its chip, so no status is cut.
const COLUMN_WIDTHS = "grid-cols-[0.9fr_1.15fr_0.8fr_auto_0.8fr_10px]";

/** The list once it has quotations, for who has none yet: the columns, a status per row, the rest grey. */
const Example = () => {
  const { columns } = useT().t.quotations;
  return (
    <Panel className="flex-1 py-0">
      <div className={cn("grid items-center gap-x-1.5 px-2 py-1.5 text-[9px] font-semibold leading-3 text-gray-500", COLUMN_WIDTHS)}>
        {QUOTATION_TABLE.columns.map((id) => (
          <span key={id} className={cn("truncate", id === "amount" && "text-right")}>
            {columns[id]}
          </span>
        ))}
        <span />
      </div>
      {EXAMPLE_ROWS.map((status, row) => (
        <div
          key={status}
          className={cn("grid items-center gap-x-1.5 border-t border-gray-200 px-2 py-2", COLUMN_WIDTHS)}
        >
          <HiddenValue width={["85%", "70%", "78%"][row]} />
          <HiddenValue width="80%" />
          <HiddenValue width="75%" />
          <span className="flex min-w-0">
            <StatusChip status={status} />
          </span>
          <HiddenValue width="80%" className="justify-end" />
          <MoreVertical size={11} className="text-gray-500" />
        </div>
      ))}
    </Panel>
  );
};

const ExportAndView = () => {
  const { columns } = useT().t.quotations;
  const names = QUOTATION_TABLE.columns.map((id) => columns[id]);
  return (
    <>
      <ExportPreview columns={names} count={EXPORTED} />
      <ViewPreview columns={names} />
    </>
  );
};

/** What the highlighted parts of /sales/quotation open or mean, by step. */
export const QUOTATION_PREVIEWS: Partial<Record<QuotationTourStepId, React.ComponentType>> = {
  add: AddForm,
  filters: Filters,
  search: Sort,
  status: StatusFlow,
  actions: RowMenus,
  empty: Example,
  view: ExportAndView,
};
