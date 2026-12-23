"use client";

import { ArrowDown, ArrowRight, ChevronDown, CircleStop, Edit3, Layout, Save, Search, Send } from "lucide-react";
import { useT } from "@/lib/hooks/useT";
import { CAMPAIGN_STATUS, campaignStatusChipColor, type CampaignStatusValue } from "@/lib/constants/campaign-status";
import type { EmailOverviewTourStepId } from "@/lib/tours/emailOverview";
import { cn } from "@/lib/utils";
import { CheckBox, ChipPreview, HiddenValue, Panel } from "./parts";

/** A campaign status (an API value), drawn as the page's chip: the same word and colour. */
const StatusChip = ({ status }: { status: CampaignStatusValue }) => (
  <ChipPreview label={status} color={campaignStatusChipColor(status)} />
);

/**
 * CampaignComposer, in its order (keys of `t.emailComposer`): the fields, the
 * editor's two tabs, the two recipient sources and the buttons of the bar at
 * the bottom. A test compares them.
 */
export const COMPOSER_FIELDS = ["subject", "content", "sendFrom", "recipients"] as const;
export const EDITOR_TABS = ["simple", "visualBuilder"] as const;
export const RECIPIENT_SOURCES = ["sourceMailingList", "sourceSubscriber"] as const;
export const COMPOSER_BUTTONS = ["cancel", "saveDraft", "createAndSend"] as const;

const Label = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("truncate text-[10px] font-semibold", className)}>{children}</div>
);

const Box = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("mt-0.5 flex items-center gap-1 rounded border border-gray-300 px-1.5 py-1 text-[9.5px] text-gray-400", className)}>
    {children}
  </div>
);

const Radio = ({ label, checked }: { label: string; checked?: boolean }) => (
  <div className="flex items-center gap-1 py-px text-[9.5px]">
    <span className={cn("flex h-2.5 w-2.5 shrink-0 items-center justify-center rounded-full border", checked ? "border-[#5479EE]" : "border-gray-400")}>
      {checked && <span className="h-1 w-1 rounded-full bg-[#5479EE]" />}
    </span>
    <span className="truncate">{label}</span>
  </div>
);

/**
 * The New Campaign page: the email on the left (subject, then the editor with
 * its two tabs), on the right who sends it and to whom, with Mailing List
 * chosen as it is at first, and the bar at the bottom. The text and the lists
 * are the user's own, so grey bars.
 */
const Composer = () => {
  const text = useT().t.emailComposer;
  const { picker, editor } = text;
  const [cancel, saveDraft, createAndSend] = COMPOSER_BUTTONS.map((id) => text[id]);
  return (
    <Panel className="flex-1 px-3 py-2">
      <div className="text-[13px] font-semibold text-[#5479EE]">{text.createTitle}</div>
      <div className="mt-1 grid grid-cols-[1.35fr_1fr] gap-2.5">
        <div className="min-w-0">
          <Label>{text.subject}</Label>
          <Box>
            <span className="truncate">{text.subjectPlaceholder}</span>
          </Box>
          <Label className="mt-1.5">{text.content}</Label>
          <div className="mt-0.5 overflow-hidden rounded border border-gray-300">
            <div className="flex border-b border-gray-200 bg-gray-50 text-[9px] font-medium">
              {EDITOR_TABS.map((id, i) => {
                const Icon = i === 0 ? Edit3 : Layout;
                return (
                  <span
                    key={id}
                    className={cn(
                      "flex min-w-0 items-center gap-0.5 px-1 py-1",
                      i === 0 ? "border-b-2 border-[#5479EE] text-[#5479EE]" : "text-gray-500",
                    )}
                  >
                    <Icon size={9} className="shrink-0" />
                    <span className="truncate">{editor[id]}</span>
                  </span>
                );
              })}
            </div>
            <div className="flex flex-col gap-0.5 px-2 py-1.5">
              <HiddenValue width="80%" />
              <HiddenValue width="95%" />
              <HiddenValue width="60%" />
            </div>
          </div>
        </div>
        <div className="min-w-0">
          <Label>{text.sendFrom}</Label>
          <Box>
            <span className="truncate">{text.defaultSender}</span>
            <ChevronDown size={10} className="ml-auto shrink-0 text-gray-500" />
          </Box>
          <Label className="mt-1.5">{text.recipients}</Label>
          <div className="mt-0.5">
            {RECIPIENT_SOURCES.map((id, i) => (
              <Radio key={id} label={picker[id]} checked={i === 0} />
            ))}
          </div>
          <Box className="mt-1">
            <Search size={9} className="shrink-0" />
            <span className="truncate">{picker.searchLists}</span>
          </Box>
          <div className="mt-1 grid grid-cols-2 gap-1">
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center gap-1 rounded border border-gray-300 px-1 py-1">
                <CheckBox checked={i === 0} />
                <HiddenValue width={["75%", "60%"][i]} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-1 border-t border-gray-200 pt-1.5 text-[9.5px] font-medium">
        <span className="shrink-0 rounded border border-gray-300 px-1.5 py-1 text-gray-600">{cancel}</span>
        <span className="flex shrink-0 items-center gap-0.5 rounded border border-[#5479EE] px-1.5 py-1 text-[#5479EE]">
          <Save size={9} />
          {saveDraft}
        </span>
        <span className="flex shrink-0 items-center gap-0.5 rounded bg-[#5479EE] px-1.5 py-1 text-white">
          <Send size={9} />
          {createAndSend}
        </span>
      </div>
    </Panel>
  );
};

/**
 * The path of a campaign, by part: a test checks that it has every status, and
 * that "Stop sending" on the Campaigns page works on the ones while sending.
 */
export const STATUS_FLOW = {
  start: CAMPAIGN_STATUS.DRAFT,
  sending: [CAMPAIGN_STATUS.IN_QUEUE, CAMPAIGN_STATUS.PROCESSING],
  ends: [CAMPAIGN_STATUS.SENT, CAMPAIGN_STATUS.FAILED],
  stopped: CAMPAIGN_STATUS.STOPPED,
} as const;

/** Draft → Create & Send → In Queue → Processing → Sent or Failed; Stop sending → Stopped. */
const StatusFlow = () => {
  const { t } = useT();
  const arrow = "shrink-0 text-gray-400";
  return (
    <Panel className="flex flex-1 flex-col items-center gap-1 px-3 py-3">
      <StatusChip status={STATUS_FLOW.start} />
      <div className="flex items-center gap-1 text-[9.5px] font-semibold text-gray-500">
        <ArrowDown size={12} className={arrow} />
        <Send size={10} className="shrink-0" />
        <span className="truncate">{t.emailComposer.createAndSend}</span>
      </div>
      <div className="flex items-center gap-1">
        <StatusChip status={STATUS_FLOW.sending[0]} />
        <ArrowRight size={12} className={arrow} />
        <StatusChip status={STATUS_FLOW.sending[1]} />
      </div>
      <ArrowDown size={12} className={arrow} />
      <div className="flex items-center gap-1.5">
        {STATUS_FLOW.ends.map((status) => (
          <StatusChip key={status} status={status} />
        ))}
      </div>
      <div className="mt-1.5 flex w-full items-center justify-center gap-1 border-t border-dashed border-gray-300 pt-2 text-[9.5px] font-semibold text-gray-500">
        <CircleStop size={10} className="shrink-0" />
        <span className="truncate">{t.emailCampaigns.actions.stop}</span>
        <ArrowRight size={12} className={arrow} />
        <StatusChip status={STATUS_FLOW.stopped} />
      </div>
    </Panel>
  );
};

/** "Dikirim {date}" as its words around a grey bar. */
const Around = ({ template, name }: { template: string; name: string }) => {
  const [before, after] = template.split(`{${name}}`);
  return (
    <>
      {before.trim() && <span className="shrink-0">{before.trim()}</span>}
      <span className="h-1.5 w-8 shrink-0 rounded-full bg-gray-300" />
      {after?.trim() && <span className="shrink-0">{after.trim()}</span>}
    </>
  );
};

/** The list once there are campaigns, for who has none yet: every value grey but the status. */
export const EXAMPLE_STATUSES = [CAMPAIGN_STATUS.SENT, CAMPAIGN_STATUS.IN_QUEUE, CAMPAIGN_STATUS.DRAFT] as const;

const Example = () => {
  const text = useT().t.emailOverview;
  return (
    <Panel className="flex-1 py-0">
      {EXAMPLE_STATUSES.map((status, row) => (
        <div key={status} className={cn("flex items-center gap-2 px-3 py-2", row > 0 && "border-t border-gray-200")}>
          <div className="min-w-0 flex-1">
            <HiddenValue width={["70%", "85%", "60%"][row]} />
            <div className="flex items-center gap-1 text-[9.5px] text-gray-500">
              {/* Only a Sent campaign has a date; the others are not sent yet. */}
              {status === CAMPAIGN_STATUS.SENT ? (
                <Around template={text.sentAt} name="date" />
              ) : (
                <span className="shrink-0">{text.notSent}</span>
              )}
              <span className="h-[3px] w-[3px] shrink-0 rounded-full bg-gray-400" />
              <Around template={text.recipients.other} name="count" />
            </div>
          </div>
          <StatusChip status={status} />
        </div>
      ))}
    </Panel>
  );
};

/** The New Campaign page and the path of a campaign: the Campaigns guide shows them too. */
export { Composer as CampaignComposerPreview, StatusFlow as CampaignStatusFlowPreview };

/** What the highlighted parts of /email-marketing open or mean, by step. */
export const EMAIL_OVERVIEW_PREVIEWS: Partial<Record<EmailOverviewTourStepId, React.ComponentType>> = {
  add: Composer,
  status: StatusFlow,
  empty: Example,
};
