import { readFileSync } from "node:fs";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { formatText } from "@/lib/utils/language";
import {
  CHAT_CHANNELS,
  DETAIL_FIELDS,
  NEW_CONTACT_LINES,
  OMNICHANNEL_PREVIEWS,
  START_CARDS,
  STATUS_BUTTONS,
} from "./OmnichannelPreviews";
import { between, checkNoRecordData, checkPreviews } from "./previewChecks";

// Vitest compiles JSX to React.createElement, and the components do not import React.
vi.stubGlobal("React", React);

const read = (file: string) => readFileSync(file, "utf8");
const DIR = "components/omnichannel/";
const LIST_CODE = read(`${DIR}ContactListSidebar.tsx`);
const PANEL_CODE = read(`${DIR}ConversationPanel.tsx`);
const HEADER_CODE = read(`${DIR}ConversationHeader.tsx`);
const DETAILS_CODE = read(`${DIR}ConversationDetailSidebar.tsx`);
const EMAIL_CODE = read(`${DIR}EmailComposer.tsx`);

const ids = (code: string, pattern: RegExp) => Array.from(code.matchAll(pattern), (m) => m[1]);

describe("the pictures of the Omnichannel guide", () => {
  // They are drawn, not photographed: a new field, button or section has to
  // be added to the picture too.
  it("draw the New Contact form with its fields in the form's order and lines, then Cancel and Create", () => {
    const form = between(LIST_CODE, "CREATE CONTACT FORM", "CONTACT LIST");
    expect(ids(form, /placeholder=\{fields\.(\w+)\}/g)).toEqual(NEW_CONTACT_LINES.flat());
    // Two fields share a line: no new line between them.
    for (const line of NEW_CONTACT_LINES.filter((fields) => fields.length === 2)) {
      expect(between(form, `fields.${line[0]}}`, `fields.${line[1]}}`)).not.toContain("<div");
    }
    expect(ids(form, /\{(?:isSubmittingContact \? .*? : )?text\.(cancel|create)\}/g)).toEqual(["cancel", "create"]);
    expect(LIST_CODE).toContain("{text.addContact}</h3>");
  });

  it("draw the channel switch above a chat in the page's order", () => {
    const switches = between(HEADER_CODE, "onChatModeChange(\"whatsapp\")", "{text.webChat}");
    expect(ids(switches, /onChatModeChange\("(\w+)"\)/g)).toEqual([...CHAT_CHANNELS.map(({ id }) => id), "web_widget"]);
    for (const { label } of CHAT_CHANNELS) expect(switches).toContain(label);
  });

  it("draw the cards that start a chat in the page's order and colours", () => {
    const cards = between(PANEL_CODE, "onStartChannel(\"whatsapp\")", "selectContact");
    // The picture is a contact who was never messaged: the SMS card shows only
    // for a contact with an SMS chat.
    expect(ids(cards, /onStartChannel\("(\w+)"\)/g)).toEqual(["whatsapp", "sms", "email"]);
    expect(between(cards, "hasSmsChat(selectedContact) && (", "text.start.sms.title")).toContain('onStartChannel("sms")');
    expect(START_CARDS.map(({ id }) => id)).toEqual(["whatsapp", "email"]);
    for (const { id, card, icon } of START_CARDS) {
      const block = between(cards, `onStartChannel("${id}")`, `text.start.${id}.title`);
      expect(block).toContain(card);
      expect(block).toContain(icon);
    }
  });

  it("draw the rows of Reply via Email and its buttons", () => {
    // A reply has the To row only: Subject is for a new email.
    expect(ids(EMAIL_CODE, /\{text\.(to|cc|bcc|subject)\}/g)).toEqual(["to", "subject"]);
    expect(between(EMAIL_CODE, "{showSubject && (", "{text.subject}")).toContain("<span");
    expect(ids(EMAIL_CODE, /\{text\.(cancel|send)\}/g)).toEqual(["cancel", "send"]);
  });

  it("draw the right panel's fields, status buttons and sections in the page's order", () => {
    expect(ids(DETAILS_CODE, /<DetailItem label=\{fields\.(\w+)\}/g)).toEqual(DETAIL_FIELDS);
    expect(DETAILS_CODE).toContain(`const STATUS_ACTIONS: SettableConversationStatus[] = ${JSON.stringify(STATUS_BUTTONS).replace(/,/g, ", ")};`);
    // The sales reading shows only for a scored conversation, so the picture leaves it out.
    expect(ids(between(DETAILS_CODE, "function ConversationDetailExtras", "interface UserOption"), /<(\w+Section)\b/g)).toEqual([
      "AssignmentSection", "StatusSection", "SalesReadingSection", "PrioritySection", "TagsSection", "NotesSection",
    ]);
    // A new conversation is Normal and Open: what the picture shows.
    expect(DETAILS_CODE).toContain('const current: ConversationPriority = priority ?? "normal";');
    expect(DETAILS_CODE).toContain('const current: ConversationStatus = status ?? "open";');
  });

  checkPreviews("omnichannel", OMNICHANNEL_PREVIEWS);

  // The chat says which service sends it: the service's name is not translated.
  const sendingVia = (["id", "en"] as const).map((language) =>
    formatText(DICTIONARIES[language].omnichannel.panel.sendingVia, { service: "WhatsApp Business API" }),
  );
  checkNoRecordData(OMNICHANNEL_PREVIEWS, ["newContact", "row", "empty", "start", "reply", "details"], sendingVia);
});
