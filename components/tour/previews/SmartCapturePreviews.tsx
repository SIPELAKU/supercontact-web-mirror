"use client";

import { ChevronDown, Copy, FileText, MoreVertical, Trash2 } from "lucide-react";
import { magnetStatusChipSx } from "@/components/smart-capture/magnetStatusChipSx";
import { useT } from "@/lib/hooks/useT";
import type { SmartCaptureStatus } from "@/lib/models/types";
import { CAPTURE_TABLE, type SmartCaptureTourStepId } from "@/lib/tours/smartCapture";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { FormButtons, FormPanel, HiddenValue, Panel } from "./parts";
import { BulkPreview, MenuPreview, SortPreview } from "./TablePreviews";

const SELECTED = 2;

/**
 * The status chip of the list, drawn small: its colours come from
 * magnetStatusChipSx, the same as the real chip. It shows the API's own word
 * (Active, Inactive, Draft), as the list does, with the arrow first.
 */
const CaptureChip = ({ status }: { status: SmartCaptureStatus }) => {
  const sx = magnetStatusChipSx(status);
  return (
    <span
      style={{ "--chip-bg": sx.bgcolor, "--chip-fg": sx.color } as React.CSSProperties}
      className="inline-flex shrink-0 items-center gap-0.5 rounded-[6px] bg-[var(--chip-bg)] px-1.5 py-[3px] text-[10px] font-semibold leading-3 text-[var(--chip-fg)] dark:bg-[color-mix(in_srgb,var(--chip-fg)_18%,transparent)] dark:text-[color-mix(in_srgb,var(--chip-fg)_70%,white)]"
    >
      <ChevronDown size={10} className="shrink-0" />
      {status}
    </span>
  );
};

/** The add page: its two buttons, the three parts, and the first fields of the first part. */
const AddForm = () => {
  const { editor, reward } = useT().t.smartCapture;
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <FormButtons labels={[editor.saveDraft, editor.publish]} />
      <div className="flex gap-2">
        <Panel className="w-[104px] shrink-0 px-1.5">
          {(["reward", "form", "outreach"] as const).map((id, i) => (
            <div
              key={id}
              className={cn(
                "rounded px-1.5 py-1 text-[10px] font-medium leading-3",
                i === 0 ? "bg-[#E0E7FD] text-[#5479EE] dark:bg-[#1A2340]" : "text-gray-600",
              )}
            >
              {editor.steps[id]}
            </div>
          ))}
        </Panel>
        <FormPanel
          title={reward.title}
          oneColumn
          fields={[
            { label: reward.server, value: reward.serverPlaceholder, dropdown: true },
            { label: reward.name, value: reward.namePlaceholder },
            { label: reward.asset, value: reward.chooseFile },
          ]}
        />
      </div>
    </div>
  );
};

const Sort = () => {
  const { columns } = useT().t.smartCapture.list;
  return <SortPreview columns={CAPTURE_TABLE.sortable.map((id) => columns[id])} />;
};

/** The detail page of a published magnet: its numbers, its public link and the leads, every value grey. */
const Detail = () => {
  const { t } = useT();
  const { detail, configuration, submissions } = t.smartCapture;
  return (
    <Panel className="flex-1 px-3 py-2.5">
      <div className="grid grid-cols-3 gap-1.5">
        {[t.smartCapture.totalViews, detail.validLeads, t.smartCapture.conversionRate].map((label) => (
          <div key={label} className="min-w-0 rounded border border-gray-200 px-1.5 py-1.5">
            <div className="line-clamp-2 text-[9px] leading-3 text-gray-500">{label}</div>
            <HiddenValue width="55%" />
          </div>
        ))}
      </div>
      <div className="mt-2.5 truncate text-[9.5px] font-semibold text-gray-500">{configuration.publicLink}</div>
      <div className="mt-0.5 flex items-center gap-1.5 rounded border border-gray-300 px-2 py-0.5">
        <HiddenValue width="80%" />
        <Copy size={11} className="shrink-0 text-gray-500" />
      </div>
      <div className="mt-2.5 truncate text-[11px] font-bold">{submissions.title}</div>
      <div className="mt-1 grid grid-cols-2 gap-x-2 border-b border-gray-200 pb-1 text-[9px] font-semibold text-gray-500">
        <span className="truncate">{submissions.columns.name}</span>
        <span className="truncate">{submissions.columns.emailStatus}</span>
      </div>
      {["70%", "58%"].map((width) => (
        <div key={width} className="grid grid-cols-2 gap-x-2 border-b border-gray-100 py-1">
          <HiddenValue width={width} />
          <HiddenValue width="45%" />
        </div>
      ))}
    </Panel>
  );
};

/** The colours of StatusCell's menu items. */
export const STATUS_ITEM_COLORS = { setActive: "text-[#16A34A]", setInactive: "text-[#EF4444]" } as const;

/**
 * What the chip's menu offers, as StatusCell builds it: every item but the one
 * setting the status the magnet already has, so a Draft has both.
 */
export const STATUS_MENUS = [
  { status: "Active", items: ["setInactive"] },
  { status: "Inactive", items: ["setActive"] },
  { status: "Draft", items: ["setActive", "setInactive"] },
] as const satisfies readonly { status: SmartCaptureStatus; items: readonly (keyof typeof STATUS_ITEM_COLORS)[] }[];

const StatusMenus = () => {
  const text = useT().t.smartCapture;
  return (
    <div className="grid w-full grid-cols-2 content-start gap-3">
      {STATUS_MENUS.map(({ status, items }) => (
        <div key={status} className="flex min-w-0 flex-col items-start gap-1.5">
          <CaptureChip status={status} />
          <Panel className="w-full">
            {items.map((item) => (
              <div key={item} className={cn("truncate px-3 py-2 text-[12px] font-medium", STATUS_ITEM_COLORS[item])}>
                {text[item]}
              </div>
            ))}
          </Panel>
        </div>
      ))}
    </div>
  );
};

const Bulk = () => {
  const { list } = useT().t.smartCapture;
  return (
    <BulkPreview
      count={SELECTED}
      actions={[
        { label: formatText(list.duplicateCount, { count: SELECTED }) },
        { label: formatText(list.updateStatusCount, { count: SELECTED }) },
        { label: formatText(list.deleteCount, { count: SELECTED }), danger: true },
      ]}
    />
  );
};

const ROW_ACTION_ICONS = { duplicate: Copy, delete: Trash2 };

const RowMenu = () => {
  const { list } = useT().t.smartCapture;
  return (
    <MenuPreview
      items={CAPTURE_TABLE.rowActions.map((id) => ({
        label: list[id],
        icon: ROW_ACTION_ICONS[id],
        danger: id === "delete",
      }))}
    />
  );
};

const COLUMN_WIDTHS = "grid-cols-[1fr_auto_0.6fr_1.1fr_0.6fr_10px]";

/** The list once it has lead magnets, for who has none yet: the columns, the status, the rest grey. */
const Example = () => {
  const { columns } = useT().t.smartCapture.list;
  return (
    <Panel className="flex-1 py-0">
      <div className={cn("grid items-center gap-x-1.5 px-2 py-1.5 text-[9px] font-semibold leading-3 text-gray-500", COLUMN_WIDTHS)}>
        {CAPTURE_TABLE.columns.map((id) => (
          <span key={id} className="truncate">
            {columns[id]}
          </span>
        ))}
        <span />
      </div>
      {["80%", "65%", "72%"].map((width) => (
        <div key={width} className={cn("grid items-center gap-x-1.5 border-t border-gray-200 px-2 py-2", COLUMN_WIDTHS)}>
          <span className="flex min-w-0 items-center gap-1">
            <FileText size={11} className="shrink-0 text-blue-500" />
            <HiddenValue width={width} />
          </span>
          <CaptureChip status="Active" />
          <HiddenValue width="60%" />
          <HiddenValue width="55%" />
          <HiddenValue width="60%" />
          <MoreVertical size={11} className="text-gray-500" />
        </div>
      ))}
    </Panel>
  );
};

/** What the highlighted parts of /smart-capture open or mean, by step. */
export const SMART_CAPTURE_PREVIEWS: Partial<Record<SmartCaptureTourStepId, React.ComponentType>> = {
  add: AddForm,
  search: Sort,
  row: Detail,
  status: StatusMenus,
  select: Bulk,
  actions: RowMenu,
  empty: Example,
};
