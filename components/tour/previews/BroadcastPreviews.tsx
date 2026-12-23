"use client";

import { ArrowDown, Copy, Download, Eye, MoreVertical, Pencil, RefreshCw, Send, Trash2 } from "lucide-react";
import { broadcastStatusChip } from "@/components/whatsapp-marketing/broadcasting-wa/broadcastStatus";
import { useT } from "@/lib/hooks/useT";
import { WA_BROADCAST_TABLE, type WaBroadcastTourStepId } from "@/lib/tours/waBroadcasts";
import { BROADCAST_STATUSES } from "@/lib/types/whatsapp-marketing";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { ChipPreview, type ChipColor, FormButtons, FormPanel, HiddenValue, Panel } from "./parts";
import { BulkPreview, ExportPreview, FilterPreview, MenuPreview, SortPreview, ViewPreview } from "./TablePreviews";

const SELECTED = 2;
const EXPORTED = 25;

/** A broadcast status (an API value), drawn as the table's chip: the same words and colours. */
const StatusChip = ({ status }: { status: (typeof BROADCAST_STATUSES)[number] }) => {
  const { statuses } = useT().t.waBroadcasts;
  return <ChipPreview {...broadcastStatusChip(status, statuses)} />;
};

/**
 * AddBroadcastModal, in its order (keys of `t.waBroadcasts.form`): the fields
 * at the top, the two audience buttons, and the buttons at the bottom. "Send
 * From" is left out: it shows only with more than one WhatsApp account. A test
 * compares them.
 */
export const CREATE_FIELDS = ["name", "template"] as const;
export const AUDIENCE_BUTTONS = ["individual", "groups"] as const;
export const CREATE_BUTTONS = ["cancel", "saveDraft", "send"] as const;

const InputBox = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("mt-0.5 truncate rounded border border-gray-300 px-2 py-1 text-[10.5px] text-gray-400", className)}>
    {children}
  </div>
);

/**
 * The Create Broadcast window: name and template, the audience with Individual
 * Contacts chosen, one template variable, then Cancel on the left and the two
 * ways to save on the right.
 */
const CreateWindow = () => {
  const { form } = useT().t.waBroadcasts;
  const [cancel, ...save] = CREATE_BUTTONS.map((id) => form[id]);
  return (
    <FormPanel
      title={form.createTitle}
      fields={[
        { label: form.name, value: form.namePlaceholder },
        { label: form.template, value: form.chooseTemplate, dropdown: true },
      ]}
    >
      <div className="mt-2.5 border-t border-gray-200 pt-2">
        <div className="truncate text-[10.5px] font-semibold">{form.audience}</div>
        <div className="mt-1 flex gap-1">
          {AUDIENCE_BUTTONS.map((id, i) => (
            <span
              key={id}
              className={cn(
                "truncate rounded px-1.5 py-0.5 text-[10px] font-semibold",
                i === 0 ? "bg-[#5479EE] text-white" : "border border-[#5479EE] text-[#5479EE]",
              )}
            >
              {form[id]}
            </span>
          ))}
        </div>
        <InputBox className="mt-1.5">{form.searchContacts}</InputBox>
      </div>
      <div className="mt-2 border-t border-gray-200 pt-2">
        <div className="truncate text-[10.5px] font-semibold">{form.variablesTitle}</div>
        <div className="mt-1 text-[9.5px] font-semibold">{formatText(form.variable, { n: 1 })}</div>
        <InputBox>{form.variablePlaceholder}</InputBox>
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-1.5">
        <span className="shrink-0 rounded border border-[#5479EE] px-2 py-1 text-[10.5px] font-medium text-[#5479EE]">
          {cancel}
        </span>
        <FormButtons labels={save} />
      </div>
    </FormPanel>
  );
};

/** Four statuses: FilterPanel shows them as choices, with "any" first. They are the API's words, shown as they are. */
const Filters = () => {
  const { t } = useT();
  const label = t.waBroadcasts.columns.status;
  return (
    <FilterPreview
      groups={[
        {
          label,
          mark: "radio",
          options: [formatText(t.table.anyValue, { label: label.toLowerCase() }), ...BROADCAST_STATUSES],
          on: true,
        },
      ]}
    />
  );
};

const Sort = () => {
  const { columns } = useT().t.waBroadcasts;
  return <SortPreview columns={WA_BROADCAST_TABLE.sortable.map((id) => columns[id])} />;
};

/** Draft → Send Broadcast → In Queue → Sent or Failed. */
const StatusFlow = () => {
  const { form } = useT().t.waBroadcasts;
  const arrow = "shrink-0 text-gray-400";
  return (
    <Panel className="flex flex-1 flex-col items-center gap-1 px-3 py-3">
      <StatusChip status="Draft" />
      <div className="flex items-center gap-1 text-[9.5px] font-semibold text-gray-500">
        <ArrowDown size={12} className={arrow} />
        <Send size={10} className="shrink-0" />
        <span className="truncate">{form.send}</span>
      </div>
      <StatusChip status="In Queue" />
      <ArrowDown size={12} className={arrow} />
      <div className="flex items-center gap-1.5">
        <StatusChip status="Sent" />
        <StatusChip status="Failed" />
      </div>
    </Panel>
  );
};

/** ViewBroadcastStatsModal's boxes and its recipient list's columns, in its order. A test compares them. */
export const STAT_CARDS = ["sent", "delivered", "read", "failed"] as const;
export const RECIPIENT_COLUMNS = ["name", "phone", "status", "error", "actions"] as const;
/**
 * How the list colours a recipient's status (the API's word, shown as it is). A test compares them.
 * Failed first: on a short screen the bottom of the picture fades out.
 */
export const RECIPIENT_STATUS_COLORS = { failed: "error", read: "success" } as const satisfies Record<string, ChipColor>;

const CARD_COLORS: Record<(typeof STAT_CARDS)[number], string> = {
  sent: "border-[#5479EE]",
  delivered: "border-[#0288D1] dark:border-[#29B6F6]",
  read: "border-[#2E7D32] dark:border-[#66BB6A]",
  failed: "border-[#EF4444]",
};
const RECIPIENT_WIDTHS = "grid-cols-[1fr_1fr_0.8fr_1fr_auto]";

/**
 * What a row opens: the stats window. The name and every number grey, the four
 * boxes that each download their recipients, and the recipient list with one
 * for whom it failed and one who read the message.
 */
const StatsWindow = () => {
  const { metrics, stats } = useT().t.waBroadcasts;
  const rows = Object.entries(RECIPIENT_STATUS_COLORS);
  return (
    <Panel className="flex-1 px-3 py-2.5">
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-[12px] font-semibold">{stats.title}</span>
        <span className="flex shrink-0 items-center gap-1 rounded border border-[#5479EE] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#5479EE]">
          <RefreshCw size={9} className="shrink-0" />
          {stats.reload}
        </span>
      </div>
      {/* As in the window: the boxes two by two on the left, the message on the right.
          Halves, not 5 to 7: a narrower box puts its label under the download icon. */}
      <div className="mt-1.5 grid grid-cols-2 gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <HiddenValue width="60%" className="max-w-[55%]" />
            <StatusChip status="Sent" />
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-1">
            {STAT_CARDS.map((id) => (
              <div key={id} className={cn("relative rounded border px-1.5 pb-1 pt-0.5 text-center", CARD_COLORS[id])}>
                <Download size={8} className="absolute right-1 top-1 text-gray-500" />
                <div className="truncate text-[9px] text-gray-500">{metrics[id]}</div>
                <HiddenValue width="45%" className="justify-center" />
              </div>
            ))}
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-[10px] font-semibold">{stats.preview}</div>
          <div className="mt-1 flex flex-col gap-1.5 rounded bg-gray-100 px-2 py-2">
            <HiddenValue width="85%" />
            <HiddenValue width="95%" />
            <HiddenValue width="60%" />
          </div>
        </div>
      </div>
      <div className="mt-2 text-[10.5px] font-semibold">{stats.recipientsTitle}</div>
      <div className="mt-1 rounded border border-gray-200">
        <div className={cn("grid gap-x-1.5 px-2 py-1 text-[9px] font-semibold text-gray-500", RECIPIENT_WIDTHS)}>
          {RECIPIENT_COLUMNS.map((id) => (
            <span key={id} className="truncate">
              {stats.columns[id]}
            </span>
          ))}
        </div>
        {rows.map(([status, color], row) => (
          <div key={status} className={cn("grid items-center gap-x-1.5 border-t border-gray-200 px-2 py-1", RECIPIENT_WIDTHS)}>
            <HiddenValue width={["65%", "80%"][row]} />
            <HiddenValue width="85%" />
            <span className="flex min-w-0">
              <ChipPreview label={status} color={color} outlined />
            </span>
            {/* Only a failed message has an error. */}
            {status === "failed" ? <HiddenValue width="90%" /> : <span />}
            <Pencil size={10} className="text-gray-500" />
          </div>
        ))}
      </div>
    </Panel>
  );
};

/** The bulk bar's buttons in BroadcastingWAClient's order, with the look AppButton gives each. A test compares them. */
export const BULK_BUTTONS = [{ id: "duplicate" }, { id: "delete", danger: true }] as const;

const Bulk = () => {
  const { bulk } = useT().t.waBroadcasts;
  return (
    <BulkPreview
      count={SELECTED}
      actions={BULK_BUTTONS.map((button) => ({ ...button, label: formatText(bulk[button.id], { count: SELECTED }) }))}
    />
  );
};

const ROW_ACTION_ICONS = { view: Eye, duplicate: Copy, edit: Pencil, delete: Trash2 };
/** The actions only a Draft can take, and the line the menu writes under them for the others. A test compares them. */
export const DRAFT_ONLY = { edit: "editDraftOnly", delete: "deleteDraftOnly" } as const;

/** The ⋮ menu of a Draft, beside that of a sent broadcast, where Edit and Delete are off and say why. */
const RowMenus = () => {
  const { actions } = useT().t.waBroadcasts;
  return (
    <>
      {(["Draft", "Sent"] as const).map((status) => (
        <div key={status} className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <StatusChip status={status} />
          <MenuPreview
            compact
            items={WA_BROADCAST_TABLE.rowActions.map((id) => {
              const blocked = status !== "Draft" && id in DRAFT_ONLY;
              return {
                label: actions[id],
                icon: ROW_ACTION_ICONS[id],
                danger: id === "delete",
                disabled: blocked,
                reason: blocked ? actions[DRAFT_ONLY[id as keyof typeof DRAFT_ONLY]] : undefined,
              };
            })}
          />
        </div>
      ))}
    </>
  );
};

/** The list once it has broadcasts, for who has none yet: every value grey but the status. */
const EXAMPLE_STATUSES = ["Sent", "In Queue", "Draft"] as const;
const COLUMN_WIDTHS = "grid-cols-[1.2fr_auto_1fr_0.5fr_0.9fr_10px]";

const Example = () => {
  const { columns } = useT().t.waBroadcasts;
  return (
    <Panel className="flex-1 py-0">
      <div className={cn("grid items-center gap-x-1.5 px-2 py-1.5 text-[9px] font-semibold leading-3 text-gray-500", COLUMN_WIDTHS)}>
        {WA_BROADCAST_TABLE.columns.map((id) => (
          <span key={id} className="truncate">
            {columns[id]}
          </span>
        ))}
        <span />
      </div>
      {EXAMPLE_STATUSES.map((status, row) => (
        <div key={status} className={cn("grid items-center gap-x-1.5 border-t border-gray-200 px-2 py-1.5", COLUMN_WIDTHS)}>
          <HiddenValue width={["85%", "70%", "78%"][row]} />
          <span className="flex min-w-0">
            <StatusChip status={status} />
          </span>
          <HiddenValue width="90%" />
          <HiddenValue width="60%" />
          <HiddenValue width="80%" />
          <MoreVertical size={11} className="text-gray-500" />
        </div>
      ))}
    </Panel>
  );
};

/** BroadcastingWATable turns on density but not full screen. A test compares them. */
export const VIEW_OPTIONS = { density: true, fullScreen: false } as const;

const ExportAndView = () => {
  const { columns } = useT().t.waBroadcasts;
  const names = WA_BROADCAST_TABLE.columns.map((id) => columns[id]);
  return (
    <>
      <ExportPreview columns={names} count={EXPORTED} />
      <ViewPreview columns={names} {...VIEW_OPTIONS} />
    </>
  );
};

/** What the highlighted parts of /whatsapp-marketing/broadcasting-wa open or mean, by step. */
export const WA_BROADCAST_PREVIEWS: Partial<Record<WaBroadcastTourStepId, React.ComponentType>> = {
  create: CreateWindow,
  filters: Filters,
  search: Sort,
  status: StatusFlow,
  row: StatsWindow,
  select: Bulk,
  actions: RowMenus,
  empty: Example,
  view: ExportAndView,
};
