"use client";

import {
  Activity,
  CircleStop,
  Copy,
  Download,
  Mail,
  MoreVertical,
  MousePointerClick,
  Pencil,
  RefreshCcw,
  RotateCw,
  Trash2,
} from "lucide-react";
import { useT } from "@/lib/hooks/useT";
import {
  CAMPAIGN_STATUS,
  CAMPAIGN_STATUS_OPTIONS,
  campaignStatusChipColor,
  canDeleteCampaign,
  canEditCampaign,
  canResendCampaign,
  canStopCampaign,
  type CampaignStatusValue,
} from "@/lib/constants/campaign-status";
import { EMAIL_CAMPAIGN_TABLE, type EmailCampaignTourStepId } from "@/lib/tours/emailCampaigns";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { CampaignComposerPreview, CampaignStatusFlowPreview } from "./EmailOverviewPreviews";
import { ChipPreview, type ChipColor, HiddenValue, Panel } from "./parts";
import { BulkPreview, ExportPreview, FilterPreview, MenuPreview, SortPreview, ViewPreview } from "./TablePreviews";

const SELECTED = 2;
const EXPORTED = 25;

/** A campaign status (an API value), drawn as the table's chip: the same word and colour. */
const StatusChip = ({ status }: { status: CampaignStatusValue }) => (
  <ChipPreview label={status} color={campaignStatusChipColor(status)} />
);

/** The status filter: FilterPanel shows its six statuses as choices, "All statuses" first. They are the API's words, shown as they are. */
const Filters = () => {
  const text = useT().t.emailCampaigns;
  return (
    <FilterPreview
      groups={[{ label: text.statusFilter, mark: "radio", options: [text.anyStatus, ...CAMPAIGN_STATUS_OPTIONS], on: true }]}
    />
  );
};

const Sort = () => {
  const { columns } = useT().t.emailCampaigns;
  // Eight columns: side by side, or the list is twice as tall as the picture.
  return <SortPreview columns={EMAIL_CAMPAIGN_TABLE.columns.map((id) => columns[id])} twoColumns />;
};

/** "{count} penerima" with a grey bar for the number. */
const Count = ({ template }: { template: string }) => {
  const [before, after] = template.split("{count}");
  return (
    <span className="flex min-w-0 items-center gap-1">
      {before.trim() && <span className="shrink-0">{before.trim()}</span>}
      <span className="h-1.5 w-6 shrink-0 rounded-full bg-gray-300" />
      {after?.trim() && <span className="truncate">{after.trim()}</span>}
    </span>
  );
};

/**
 * CampaignStatsPanel's first four cards (keys of `t.emailCampaigns.stats.cards`),
 * the ones that download their subscribers. The rates after them are left out
 * of the picture, which has no room for a second row. A test compares them.
 */
export const EXPORT_CARDS = ["delivered", "opened", "clicked", "bounced"] as const;
/** The subscriber list's columns, in its order. A test compares them. */
export const SUBSCRIBER_COLUMNS = ["name", "email", "status", "errorMessage"] as const;
/**
 * How that list colours a subscriber's status (the API's word, shown as it is).
 * Bounced first: on a short screen the bottom of the picture fades out. A test
 * compares them.
 */
export const SUBSCRIBER_STATUS_COLORS = { bounced: "error", opened: "success" } as const satisfies Record<string, ChipColor>;

const CARD_ICONS: Record<(typeof EXPORT_CARDS)[number], { icon: React.ElementType; color: string }> = {
  delivered: { icon: Mail, color: "#0ea5e9" },
  opened: { icon: Activity, color: "#10b981" },
  clicked: { icon: MousePointerClick, color: "#8b5cf6" },
  bounced: { icon: RefreshCcw, color: "#ef4444" },
};
const SUBSCRIBER_WIDTHS = "grid-cols-[1fr_1.2fr_auto_1fr]";

/**
 * What a row opens: the campaign page of a Sent campaign, which has Delete
 * only (Resend is for Failed, Edit for Draft and Failed). The subject and every
 * number grey: the summary, the cards that download, the preview of the email,
 * and the subscriber list with one who bounced and one who opened it. In one
 * column, as the page is on a narrow screen: the picture is narrow too. The
 * line under the subject ("Sent · 100 recipients") is left out: the summary
 * says the same.
 */
const DetailPage = () => {
  const text = useT().t.emailCampaigns;
  const { stats, actions } = text;
  const sent = CAMPAIGN_STATUS.SENT;
  return (
    <Panel className="flex-1 px-2.5 py-2">
      <div className="flex items-center gap-2">
        <HiddenValue width="60%" />
        <span className="flex shrink-0 items-center gap-1 rounded bg-red-500 px-1.5 py-0.5 text-[9.5px] font-semibold text-white">
          <Trash2 size={9} className="shrink-0" />
          {actions.delete}
        </span>
        <RefreshCcw size={10} className="shrink-0 text-gray-500" />
      </div>
      <div className="mt-1 grid grid-cols-3 gap-1 rounded bg-gray-100 px-1.5 py-1 text-[9px] leading-3 dark:bg-white/5">
        <div className="min-w-0">
          <div className="truncate text-gray-500">{stats.status}</div>
          <div className="truncate font-semibold">{sent}</div>
        </div>
        <div className="min-w-0">
          <div className="truncate text-gray-500">{stats.sentDate}</div>
          <HiddenValue width="70%" className="h-3" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-gray-500">{stats.totalTarget}</div>
          <Count template={stats.recipients.other} />
        </div>
      </div>
      <div className="mt-1 grid grid-cols-4 gap-1">
        {EXPORT_CARDS.map((id) => {
          const { icon: Icon, color } = CARD_ICONS[id];
          return (
            <div key={id} className="relative flex items-center gap-1 rounded border border-gray-200 px-1 py-0.5">
              <Icon size={10} className="shrink-0" style={{ color }} />
              <div className="min-w-0 flex-1">
                <div className="truncate pr-1.5 text-[8.5px] leading-3 text-gray-500">{stats.cards[id]}</div>
                <HiddenValue width="45%" className="h-2.5" />
              </div>
              <Download size={7} className="absolute right-0.5 top-0.5 text-gray-500" />
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex items-center gap-1.5">
        <span className="shrink-0 text-[9.5px] font-semibold">{stats.preview}</span>
        <div className="flex min-w-0 flex-1 rounded border border-gray-200 bg-gray-50 px-1.5 dark:bg-white/5">
          <HiddenValue width="80%" className="h-3" />
        </div>
      </div>
      <div className="mt-1 text-[9.5px] font-semibold">{stats.subscribersStatus}</div>
      <div className="mt-0.5 rounded border border-gray-200">
        <div className={cn("grid gap-x-1.5 px-1.5 py-0.5 text-[8.5px] font-semibold text-gray-500", SUBSCRIBER_WIDTHS)}>
          {SUBSCRIBER_COLUMNS.map((id) => (
            <span key={id} className="truncate">
              {stats.columns[id]}
            </span>
          ))}
        </div>
        {Object.entries(SUBSCRIBER_STATUS_COLORS).map(([status, color], row) => (
          <div key={status} className={cn("grid items-center gap-x-1.5 border-t border-gray-200 px-1.5 py-0.5", SUBSCRIBER_WIDTHS)}>
            <HiddenValue width={["70%", "55%"][row]} />
            <HiddenValue width="85%" />
            <span className="flex min-w-0">
              <ChipPreview label={status} color={color} outlined />
            </span>
            {/* Only a bounced or failed email has an error. */}
            {status === "bounced" ? <HiddenValue width="90%" /> : <span className="text-[9px]">-</span>}
          </div>
        ))}
      </div>
    </Panel>
  );
};

/** The bulk bar's buttons in CampaignsTable's order, with the look AppButton gives each. A test compares them. */
export const BULK_BUTTONS = [{ id: "duplicate", look: "outline" }, { id: "delete", danger: true }] as const;

const Bulk = () => {
  const { bulk } = useT().t.emailCampaigns;
  return (
    <BulkPreview
      count={SELECTED}
      actions={BULK_BUTTONS.map((button) => ({ ...button, label: formatText(bulk[button.id], { count: SELECTED }) }))}
    />
  );
};

/**
 * When each row action is there (`shows`), and when it is there but off
 * (`on`), with the line the menu writes under it. The same rules as the table,
 * which a test compares.
 */
interface ActionRule {
  shows?: (status: string) => boolean;
  on?: (status: string) => boolean;
  reason?: "editBlocked" | "deleteBlocked";
}

export const ACTION_RULES: Record<(typeof EMAIL_CAMPAIGN_TABLE.rowActions)[number], ActionRule> = {
  stop: { shows: canStopCampaign },
  resend: { shows: canResendCampaign },
  edit: { on: canEditCampaign, reason: "editBlocked" },
  duplicate: {},
  delete: { on: canDeleteCampaign, reason: "deleteBlocked" },
};

const ROW_ACTION_ICONS = { stop: CircleStop, resend: RotateCw, edit: Pencil, duplicate: Copy, delete: Trash2 };
/** One campaign while it is sent, one that failed: the two menus that differ most. */
export const MENU_STATUSES = [CAMPAIGN_STATUS.IN_QUEUE, CAMPAIGN_STATUS.FAILED] as const;

const RowMenus = () => {
  const text = useT().t.emailCampaigns;
  return (
    <>
      {MENU_STATUSES.map((status) => (
        <div key={status} className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <StatusChip status={status} />
          <MenuPreview
            compact
            items={EMAIL_CAMPAIGN_TABLE.rowActions
              .filter((id) => ACTION_RULES[id].shows?.(status) ?? true)
              .map((id) => {
                const rule = ACTION_RULES[id];
                const off = rule.on ? !rule.on(status) : false;
                return {
                  label: text.actions[id],
                  icon: ROW_ACTION_ICONS[id],
                  danger: id === "delete",
                  disabled: off,
                  reason: off && rule.reason ? text[rule.reason] : undefined,
                };
              })}
          />
        </div>
      ))}
    </>
  );
};

/**
 * The list once it has campaigns, for who has none yet: every value grey but
 * the status. Five of the eight columns, in the table's order, so the picture
 * stays readable. A test checks that they are the table's.
 */
export const EXAMPLE_COLUMNS = ["subject", "status", "recipients", "openRate", "sent"] as const;
const EXAMPLE_STATUSES = [CAMPAIGN_STATUS.SENT, CAMPAIGN_STATUS.IN_QUEUE, CAMPAIGN_STATUS.DRAFT] as const;
const COLUMN_WIDTHS = "grid-cols-[1.3fr_auto_0.7fr_0.7fr_0.9fr_10px]";

const Example = () => {
  const { columns } = useT().t.emailCampaigns;
  return (
    <Panel className="flex-1 py-0">
      <div className={cn("grid items-center gap-x-1.5 px-2 py-1.5 text-[9px] font-semibold leading-3 text-gray-500", COLUMN_WIDTHS)}>
        {EXAMPLE_COLUMNS.map((id) => (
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
          <HiddenValue width="60%" />
          <HiddenValue width="55%" />
          <HiddenValue width="80%" />
          <MoreVertical size={11} className="text-gray-500" />
        </div>
      ))}
    </Panel>
  );
};

/** CampaignsTable turns on density and full screen. A test compares them. */
export const VIEW_OPTIONS = { density: true, fullScreen: true } as const;

const ExportAndView = () => {
  const { columns } = useT().t.emailCampaigns;
  const names = EMAIL_CAMPAIGN_TABLE.columns.map((id) => columns[id]);
  return (
    <>
      <ExportPreview columns={names} count={EXPORTED} />
      <ViewPreview columns={names} twoColumns {...VIEW_OPTIONS} />
    </>
  );
};

/** What the highlighted parts of /email-marketing/campaigns open or mean, by step. */
export const EMAIL_CAMPAIGN_PREVIEWS: Partial<Record<EmailCampaignTourStepId, React.ComponentType>> = {
  add: CampaignComposerPreview,
  filters: Filters,
  search: Sort,
  status: CampaignStatusFlowPreview,
  row: DetailPage,
  select: Bulk,
  actions: RowMenus,
  empty: Example,
  view: ExportAndView,
};
