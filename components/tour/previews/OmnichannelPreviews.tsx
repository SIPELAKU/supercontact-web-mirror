"use client";

import {
  Bold,
  ChevronDown,
  ChevronRight,
  Flame,
  Italic,
  List,
  ListOrdered,
  Mail,
  MessageCircle,
  Paperclip,
  Send,
  Smartphone,
  Strikethrough,
  Ticket,
  Trash,
  UserRound,
  X,
} from "lucide-react";
import { useT } from "@/lib/hooks/useT";
import type { OmnichannelTourStepId } from "@/lib/tours/omnichannel";
import { cn } from "@/lib/utils";
import { formatText } from "@/lib/utils/language";
import { HiddenValue, Panel } from "./parts";

/**
 * The fields of the New Contact form, line by line, as the keys of
 * `t.contacts.columns` (its placeholders). A test compares them with
 * ContactListSidebar.
 */
export const NEW_CONTACT_LINES = [["name"], ["email", "phone"], ["company", "position"], ["address"]] as const;

/** A box of a form with its placeholder: the form has no labels. */
const Placeholder = ({ text, tall }: { text: string; tall?: boolean }) => (
  <div
    className={cn(
      "min-w-0 truncate rounded border border-gray-300 bg-white px-2 py-1 text-[10.5px] text-gray-400",
      tall && "h-9",
    )}
  >
    {text}
  </div>
);

/** What New Contact opens above the list: the form, then Cancel and Create side by side. */
const NewContact = () => {
  const { t } = useT();
  const text = t.omnichannel.list;
  const fields = t.contacts.columns;
  return (
    <Panel className="flex-1 px-3 py-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-bold">{text.addContact}</span>
        <X size={12} className="text-gray-400" />
      </div>
      <div className="mt-2 space-y-1.5">
        {NEW_CONTACT_LINES.map((line) => (
          <div key={line[0]} className={cn("grid gap-1.5", line.length === 2 && "grid-cols-2")}>
            {line.map((id) => (
              <Placeholder key={id} text={fields[id]} tall={id === "address"} />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-center text-[10.5px] font-medium">
        <span className="rounded border border-gray-300 py-1 text-gray-600">{text.cancel}</span>
        <span className="rounded bg-[#5479EE] py-1 text-white">{text.create}</span>
      </div>
    </Panel>
  );
};

/**
 * The channels of the switch above a chat, with their icons, in the page's
 * order (ConversationHeader). Website chat is left out: it shows only for a
 * contact who chatted from the widget, and those chats are not in this inbox.
 */
export const CHAT_CHANNELS = [
  { id: "whatsapp", label: "WhatsApp", Icon: MessageCircle },
  { id: "sms", label: "SMS", Icon: Smartphone },
  { id: "email", label: "Email", Icon: Mail },
] as const;

/** The buttons at the top right of a chat: ticket, delete, the details panel. */
const HeaderButtons = () => (
  <div className="flex shrink-0 gap-1 text-gray-400">
    {[Ticket, Trash, ChevronRight].map((Icon, i) => (
      <span key={i} className="rounded border border-gray-200 p-1">
        <Icon size={10} />
      </span>
    ))}
  </div>
);

/** The top of a chat: the name as a bar, the sentiment, and with `channels` the switch. */
const ChatHeader = ({ channels }: { channels?: boolean }) => {
  const { t } = useT();
  return (
    <div className="flex items-start gap-2 border-b border-gray-200 bg-white px-2.5 py-2">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <HiddenValue width="70%" className="max-w-[90px]" />
          <span className="shrink-0 rounded-full border border-gray-200 bg-gray-100 px-1.5 text-[8.5px] font-medium uppercase leading-3 tracking-wide text-gray-500">
            {t.omnichannel.header.noSentiment}
          </span>
        </div>
        {channels && (
          <div className="mt-1 flex w-fit rounded-md border border-gray-100 bg-gray-50 p-0.5">
            {CHAT_CHANNELS.map(({ id, label, Icon }, i) => (
              <span
                key={id}
                className={cn(
                  "flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-bold",
                  i === 0 ? "border border-gray-200 bg-white text-[#5479EE] shadow-sm" : "text-gray-400",
                )}
              >
                <Icon size={9} />
                {label}
              </span>
            ))}
          </div>
        )}
      </div>
      <HeaderButtons />
    </div>
  );
};

/** One message: theirs on the left in grey, yours on the right in blue (MessageList). Its words are the contact's, so a bar. */
const Bubble = ({ mine, width }: { mine?: boolean; width: string }) => (
  <div className={cn("flex", mine ? "justify-end" : "justify-start")}>
    <div className={cn("w-[62%] rounded-lg px-2 py-1", mine ? "bg-[#5479EE]" : "bg-gray-300")}>
      <span className="flex h-3 items-center">
        <span className={cn("h-1.5 rounded-full", mine ? "bg-white/60" : "bg-gray-400")} style={{ width }} />
      </span>
    </div>
  </div>
);

/** What a contact opens: the chat, with the channel switch above and the reply box below. */
const Chat = () => {
  const { t } = useT();
  const { composer, panel } = t.omnichannel;
  return (
    <Panel className="flex-1 py-0">
      <ChatHeader channels />
      <div className="space-y-1 bg-[#F0F2F5] px-2.5 py-1.5 dark:bg-[#111827]">
        <Bubble width="80%" />
        <Bubble mine width="65%" />
        <Bubble width="50%" />
      </div>
      <div className="flex items-center gap-1.5 border-t border-gray-100 bg-white px-2.5 py-2">
        <Paperclip size={12} className="shrink-0 text-gray-400" />
        <span className="min-w-0 flex-1 truncate rounded-full border border-gray-300 px-2.5 py-1 text-[10px] text-gray-400">
          {composer.typeMessage}
        </span>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-green-500 text-green-500">
          <Send size={11} />
        </span>
      </div>
      <div className="bg-white pb-1.5 text-center text-[7.5px] font-medium uppercase tracking-widest text-gray-400">
        {formatText(panel.sendingVia, { service: "WhatsApp Business API" })}
      </div>
    </Panel>
  );
};

/** The three cards a contact without a chat on that channel shows (ConversationPanel), with their colours. */
export const START_CARDS = [
  { id: "whatsapp", Icon: MessageCircle, card: "bg-[#F0FDF4]", icon: "bg-[#25D366]" },
  { id: "sms", Icon: Smartphone, card: "bg-[#FFFBEB]", icon: "bg-[#F59E0B]" },
  { id: "email", Icon: Mail, card: "bg-[#FFF5F7]", icon: "bg-[#E91E63]" },
] as const;

/** A contact who was never messaged: no message yet, and the cards that start a chat. */
const Start = () => {
  const { panel } = useT().t.omnichannel;
  return (
    <Panel className="flex-1 py-0">
      <ChatHeader />
      <div className="bg-[#F8F9FC] px-2.5 pb-3 pt-2.5 text-center dark:bg-[#111827]">
        <span className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-white text-gray-400 shadow-sm">
          <MessageCircle size={13} />
        </span>
        <div className="mt-1.5 text-[10px] font-semibold text-gray-500">{panel.noMessages}</div>
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {START_CARDS.map(({ id, Icon, card, icon }) => (
            <div key={id} className={cn("flex flex-col items-center rounded-lg px-1 py-2", card, "dark:bg-white/5")}>
              <span className={cn("flex h-6 w-6 items-center justify-center rounded-md text-white", icon)}>
                <Icon size={12} />
              </span>
              <span className="mt-1.5 text-[9.5px] font-bold leading-3 text-gray-900">{panel.start[id].title}</span>
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
};

/** The rows of Reply via Email: To is the contact's address, the others are empty. */
const EMAIL_ROWS = ["cc", "bcc", "subject"] as const;
const TOOLBAR = [Bold, Italic, Strikethrough, ListOrdered, List];

/** What Reply via Email opens under the chat. */
const EmailReply = () => {
  const { email } = useT().t.omnichannel;
  const placeholders = { cc: email.ccPlaceholder, bcc: email.bccPlaceholder, subject: email.subjectPlaceholder };
  return (
    <Panel className="flex-1 py-0">
      <div className="divide-y divide-gray-100">
        <div className="flex items-center gap-2 px-2.5 py-1.5">
          <span className="w-9 shrink-0 text-[8.5px] font-bold uppercase text-gray-400">{email.to}</span>
          <HiddenValue width="55%" />
        </div>
        {EMAIL_ROWS.map((id) => (
          <div key={id} className="flex items-center gap-2 px-2.5 py-1.5">
            <span className="w-9 shrink-0 text-[8.5px] font-bold uppercase text-gray-400">{email[id]}</span>
            <span className={cn("truncate text-[10px] text-gray-400", id === "subject" && "uppercase")}>{placeholders[id]}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-2 border-y border-gray-100 px-2.5 py-1 text-gray-500">
        {TOOLBAR.map((Icon, i) => (
          <Icon key={i} size={11} />
        ))}
      </div>
      <div className="h-12 px-2.5 py-1.5 text-[10px] text-gray-400">{email.bodyPlaceholder}</div>
      <div className="flex justify-end gap-1.5 border-t border-gray-100 bg-gray-50 px-2.5 py-1.5 text-[10px] font-medium">
        <span className="rounded border border-gray-300 px-2 py-0.5 text-gray-600">{email.cancel}</span>
        <span className="flex items-center gap-1 rounded bg-[#5479EE] px-2 py-0.5 text-white">
          <Send size={9} />
          {email.send}
        </span>
      </div>
    </Panel>
  );
};

/**
 * The right panel, in the page's order (ConversationDetailSidebar): the
 * contact's fields (keys of `t.contacts.columns`), then who handles the
 * conversation, its status buttons (keys of `t.workspace.statusActions`),
 * priority, tags and notes. The sales reading is left out: it shows only for a
 * conversation the AI has scored.
 */
export const DETAIL_FIELDS = ["name", "email", "phone", "company", "position"] as const;
export const STATUS_BUTTONS = ["solved", "closed", "archived", "open"] as const;

const Label = ({ children }: { children: React.ReactNode }) => (
  <div className="truncate text-[8px] font-extrabold uppercase leading-[10px] tracking-wider text-gray-400">{children}</div>
);

const Box = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("mt-px flex h-4 items-center rounded border border-gray-200 px-1.5 text-[9px]", className)}>
    {children}
  </div>
);

const Details = () => {
  const { t } = useT();
  const { details } = t.omnichannel;
  const { context, statuses, statusActions, priorities } = t.workspace;
  const fields = t.contacts.columns;
  return (
    <Panel className="flex-1 px-2.5 py-1.5">
      <div className="flex items-center justify-between">
        <span className="truncate text-[11px] font-bold uppercase leading-3 tracking-wider">{details.title}</span>
        <UserRound size={11} className="shrink-0 text-gray-400" />
      </div>
      <div className="mt-1 grid grid-cols-2 gap-x-2.5">
        <div className="min-w-0 space-y-0.5">
          {DETAIL_FIELDS.map((id, i) => (
            <div key={id}>
              <Label>{fields[id]}</Label>
              <Box>
                <HiddenValue width={["70%", "85%", "60%", "75%", "55%"][i]} />
              </Box>
            </div>
          ))}
        </div>
        {/* Read left, then right: the panel's own order, which is one column. */}
        <div className="min-w-0 space-y-0.5">
          <div>
            <Label>{details.assignedTo}</Label>
            <Box className="text-gray-400">
              <span className="truncate">{context.assignPlaceholder}</span>
            </Box>
          </div>
          <div>
            <div className="flex items-center justify-between gap-1">
              <Label>{context.status}</Label>
              <span className="shrink-0 rounded-full border border-emerald-100 bg-emerald-50 px-1.5 text-[7.5px] font-bold uppercase leading-3 text-emerald-600">
                {statuses.open}
              </span>
            </div>
            <div className="mt-px grid grid-cols-2 gap-[3px]">
              {STATUS_BUTTONS.map((id) => (
                <span
                  key={id}
                  className={cn(
                    "truncate rounded border border-gray-300 py-px text-center text-[8.5px] text-gray-600",
                    // The current status cannot be chosen again.
                    id === "open" && "opacity-40",
                  )}
                >
                  {statusActions[id]}
                </span>
              ))}
            </div>
          </div>
          <div>
            <Label>{context.priority}</Label>
            <Box>
              <span className="truncate">{priorities.normal}</span>
              <ChevronDown size={9} className="ml-auto shrink-0 text-gray-500" />
            </Box>
          </div>
          <div>
            <Label>{context.tags}</Label>
            <Box className="text-gray-400">
              <span className="truncate">{context.tagsPlaceholder}</span>
            </Box>
          </div>
          <div>
            <Label>{details.notes}</Label>
            <Box className="text-gray-400">
              <span className="truncate">{details.notePlaceholder}</span>
            </Box>
            <div className="mt-[3px] rounded bg-[#5479EE] py-px text-center text-[8.5px] font-medium text-white">
              {details.addNote}
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
};

/** One contact of the list, drawn grey: avatar, name, time, last message, channels. */
const ContactRow = ({ frequent, unread, chatted = true }: { frequent?: boolean; unread?: boolean; chatted?: boolean }) => (
  <div className="flex items-start gap-2 border-b border-gray-100 px-2.5 py-1.5">
    <span className="h-6 w-6 shrink-0 rounded-full bg-blue-100" />
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1">
        <HiddenValue width="100%" className="w-16 flex-none" />
        {frequent && <Flame size={10} className="shrink-0 text-orange-500" />}
        {chatted && <span className="ml-auto h-1.5 w-5 shrink-0 rounded-full bg-gray-200" />}
      </div>
      <div className="mt-0.5 flex items-center gap-1">
        <HiddenValue width="80%" />
        <MessageCircle size={9} className="shrink-0 text-emerald-500" />
        <Mail size={9} className="shrink-0 text-blue-400" />
        {unread && (
          <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-green-500">
            <span className="h-1 w-1.5 rounded-full bg-white" />
          </span>
        )}
      </div>
    </div>
  </div>
);

/** In place of the list while there is no contact: what it will look like. */
const ExampleContacts = () => {
  const { list } = useT().t.omnichannel;
  return (
    <Panel className="flex-1 py-0">
      <ContactRow frequent unread />
      <ContactRow unread />
      <ContactRow />
      <div className="bg-gray-50 px-2.5 pb-0.5 pt-1.5 text-[8.5px] font-bold uppercase tracking-wider text-gray-400">
        {list.noConversations}
      </div>
      <ContactRow chatted={false} />
    </Panel>
  );
};

export const OMNICHANNEL_PREVIEWS: Partial<Record<OmnichannelTourStepId, React.ComponentType>> = {
  newContact: NewContact,
  row: Chat,
  empty: ExampleContacts,
  start: Start,
  reply: EmailReply,
  details: Details,
};
