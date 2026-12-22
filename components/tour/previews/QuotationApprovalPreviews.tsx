"use client";

import { Fragment } from "react";
import { ArrowDown, ArrowRight, Check, MoreVertical, X } from "lucide-react";
import { approvalChip, type QuotationStatusValue } from "@/lib/constants/quotation-status";
import { useT } from "@/lib/hooks/useT";
import { APPROVAL_TABLE, type QuotationApprovalTourStepId } from "@/lib/tours/quotationApprovals";
import type { QuotationApprovalStatus } from "@/lib/types/Quotation";
import { cn } from "@/lib/utils";
import { ChipPreview, FormButtons, HiddenValue, Panel } from "./parts";
import { StatusChip } from "./QuotationPreviews";
import { FilterPreview, MenuPreview, SortPreview, ViewPreview } from "./TablePreviews";

/** The status chip of a request, as the queue draws it (approvalChip). */
const ApprovalChip = ({ status, self = false }: { status: QuotationApprovalStatus; self?: boolean }) => {
  const { approvals } = useT().t.quotations;
  const chip = approvalChip(status, self);
  return (
    <ChipPreview
      label={chip.label === "selfApproved" ? approvals.selfApproved : approvals.statuses[chip.label]}
      color={chip.color}
    />
  );
};

const Filters = () => {
  const { t } = useT();
  return (
    <FilterPreview
      groups={[{ label: t.quotations.approvals.includeDecided, mark: "checkbox", options: [t.table.yes] }]}
    />
  );
};

const Sort = () => {
  const { columns } = useT().t.quotations.approvals;
  return <SortPreview columns={APPROVAL_TABLE.sortable.map((id) => columns[id])} />;
};

/**
 * How a decided request leaves its quotation: Approved makes it Sent,
 * Rejected and Cancelled (the requester's recall) send it back to Draft.
 */
export const OUTCOMES: { status: QuotationApprovalStatus; self?: boolean; quotation: QuotationStatusValue }[] = [
  { status: "approved", quotation: "sent" },
  { status: "approved", self: true, quotation: "sent" },
  { status: "rejected", quotation: "draft" },
  { status: "cancelled", quotation: "draft" },
];

/** Pending → one of four, each with what it does to the quotation. */
const StatusFlow = () => {
  const { approvals } = useT().t.quotations;
  const arrow = "shrink-0 text-gray-400";
  return (
    <Panel className="flex flex-1 flex-col items-center gap-1 px-3 py-3">
      <ApprovalChip status="pending" />
      <ArrowDown size={12} className={arrow} />
      <div className="grid grid-cols-[auto_auto_auto] items-center gap-x-2 gap-y-1.5">
        <span className="text-right text-[9.5px] font-semibold text-gray-500">{approvals.breadcrumb}</span>
        <span />
        <span className="text-[9.5px] font-semibold text-gray-500">{approvals.columns.quotation}</span>
        {OUTCOMES.map(({ status, self, quotation }) => (
          <Fragment key={`${status}${self ? "-self" : ""}`}>
            <span className="flex justify-end">
              <ApprovalChip status={status} self={self} />
            </span>
            <ArrowRight size={12} className={arrow} />
            <span className="flex">
              <StatusChip status={quotation} />
            </span>
          </Fragment>
        ))}
      </div>
    </Panel>
  );
};

const ROW_ACTIONS: Record<(typeof APPROVAL_TABLE.rowActions)[number], React.ElementType> = {
  approve: Check,
  reject: X,
};

/**
 * The ⋮ menu of a waiting request, and the window that Approve opens. Its
 * sentence names the quotation, which is drawn as a bar.
 */
const Decision = () => {
  const { t } = useT();
  const { approvals, actions } = t.quotations;
  const [before, after] = approvals.approveDescription.split("{number}");
  return (
    <>
      {/* As wide as its words, so a longer language does not cut them. */}
      <div className="shrink-0">
        <MenuPreview
          compact
          items={APPROVAL_TABLE.rowActions.map((id) => ({
            label: actions[id],
            icon: ROW_ACTIONS[id],
            danger: id === "reject",
          }))}
        />
      </div>
      <Panel className="flex-[5] px-3 py-2.5">
        <div className="truncate text-[12.5px] font-bold text-blue-600">{approvals.approveTitle}</div>
        <p className="mt-1 text-[10px] leading-[14px] text-gray-600">
          {before}
          <span className="mx-0.5 inline-block h-1.5 w-9 rounded-full bg-gray-300 align-middle" />
          {after}
        </p>
        <div className="mt-2 truncate text-[10px] font-semibold">{approvals.noteLabel}</div>
        <div className="mt-0.5 h-9 rounded border border-gray-300 px-1.5 py-1 text-[9.5px] leading-3 text-gray-400">
          {approvals.notePlaceholder}
        </div>
        <FormButtons labels={[t.common.confirm.cancel, actions.approve]} className="mt-2" />
      </Panel>
    </>
  );
};

/** The columns of the example: enough to see what a request is, each with its trigger. */
const EXAMPLE_COLUMNS = ["quotation", "customer", "value", "trigger", "status"] as const;
const EXAMPLE_TRIGGERS = ["discount_percent", "margin", "both"] as const;
const COLUMN_WIDTHS = "grid-cols-[0.9fr_1fr_0.8fr_auto_auto_10px]";

/** The queue once it has requests, for who has none yet: every row waiting, the data grey. */
const Example = () => {
  const { columns, reasons } = useT().t.quotations.approvals;
  return (
    <Panel className="flex-1 py-0">
      <div className={cn("grid items-center gap-x-1.5 px-2 py-1.5 text-[9px] font-semibold leading-3 text-gray-500", COLUMN_WIDTHS)}>
        {EXAMPLE_COLUMNS.map((id) => (
          <span key={id} className={cn("truncate", id === "value" && "text-right")}>
            {columns[id]}
          </span>
        ))}
        <span />
      </div>
      {EXAMPLE_TRIGGERS.map((trigger, row) => (
        <div
          key={trigger}
          className={cn("grid items-center gap-x-1.5 border-t border-gray-200 px-2 py-2", COLUMN_WIDTHS)}
        >
          <HiddenValue width={["85%", "70%", "78%"][row]} />
          <HiddenValue width={["80%", "65%", "72%"][row]} />
          <HiddenValue width="75%" className="justify-end" />
          <span className="whitespace-nowrap text-[9.5px]">{reasons[trigger]}</span>
          <span className="flex min-w-0">
            <ApprovalChip status="pending" />
          </span>
          <MoreVertical size={11} className="text-gray-500" />
        </div>
      ))}
    </Panel>
  );
};

const View = () => {
  const { columns } = useT().t.quotations.approvals;
  return <ViewPreview columns={APPROVAL_TABLE.columns.map((id) => columns[id])} twoColumns />;
};

/** What the highlighted parts of /sales/quotation/approvals open or mean, by step. */
export const QUOTATION_APPROVAL_PREVIEWS: Partial<Record<QuotationApprovalTourStepId, React.ComponentType>> = {
  filters: Filters,
  search: Sort,
  status: StatusFlow,
  actions: Decision,
  empty: Example,
  view: View,
};
