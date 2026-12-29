import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasSmsChat } from "./smsChannel";
import { filtersShowingNewContact } from "./newContactFilters";

// The API only answers an SMS: starting one with a contact is refused (400),
// and the SMS tab lists only contacts with an SMS conversation. So SMS is
// offered only where it works, and a contact added under a tab or a period
// that never lists it moves the list to one that does.
const read = (path: string) => readFileSync(path, "utf8");
const HEADER = read("components/omnichannel/ConversationHeader.tsx");
const PANEL = read("components/omnichannel/ConversationPanel.tsx");
const PAGE = read("components/omnichannel/OmnichannelClient.tsx");

const between = (code: string, start: string, end: string) => {
  const from = code.indexOf(start);
  expect(from).toBeGreaterThan(-1);
  return code.slice(from, code.indexOf(end, from));
};

describe("SMS is offered only for a contact with an SMS chat", () => {
  it("is known from the contact's channels", () => {
    expect(hasSmsChat({ channel_types: ["sms", "whatsapp"] })).toBe(true);
    expect(hasSmsChat({ channel_types: ["email", "whatsapp"] })).toBe(false);
    expect(hasSmsChat({ channel_types: [] })).toBe(false);
  });

  it("hides the SMS switch above the chat for the others", () => {
    expect(between(HEADER, "hasSmsChat(selectedContact) && (", "</button>")).toContain('onChatModeChange("sms")');
  });

  it("hides the Start SMS Conversation card for the others, with two cards in their place", () => {
    expect(between(PANEL, "hasSmsChat(selectedContact) && (", "text.start.sms.title")).toContain('onStartChannel("sms")');
    expect(PANEL).toContain('hasSmsChat(selectedContact) ? "md:grid-cols-3 max-w-3xl" : "md:grid-cols-2 max-w-2xl"');
  });
});

describe("a contact added in Omnichannel shows in the list", () => {
  const all = { channelFilter: "all", timeFilter: 0 } as const;

  it("moves from the SMS tab to All, which lists it", () => {
    expect(filtersShowingNewContact({ channelFilter: "sms", timeFilter: 0 }, { phone_number: "+6281" })).toEqual(all);
  });

  it("leaves a period, which only counts messages", () => {
    expect(filtersShowingNewContact({ channelFilter: "all", timeFilter: 7 }, { email: "a@b.id" })).toEqual(all);
    expect(filtersShowingNewContact({ channelFilter: "whatsapp", timeFilter: 1 }, { phone_number: "+6281" })).toEqual({
      channelFilter: "whatsapp",
      timeFilter: 0,
    });
  });

  it("stays on WhatsApp with a number and on Email with an email, else goes to All", () => {
    expect(filtersShowingNewContact({ channelFilter: "whatsapp", timeFilter: 0 }, { phone_number: "+6281" }).channelFilter).toBe("whatsapp");
    expect(filtersShowingNewContact({ channelFilter: "whatsapp", timeFilter: 0 }, { phone_number: "  ", email: "a@b.id" }).channelFilter).toBe("all");
    expect(filtersShowingNewContact({ channelFilter: "email", timeFilter: 0 }, { email: "a@b.id" }).channelFilter).toBe("email");
    expect(filtersShowingNewContact({ channelFilter: "email", timeFilter: 0 }, { email: null, phone_number: "+6281" }).channelFilter).toBe("all");
  });

  it("changes nothing under All and all time", () => {
    expect(filtersShowingNewContact(all, {})).toEqual(all);
  });

  it("is applied when the page saves a contact, after marking every contact list out of date", () => {
    const saved = between(PAGE, "const createContactFlow = useCreateContact(", "const handleCreateContact");
    expect(saved).toContain('void queryClient.invalidateQueries({ queryKey: ["omnichannels", "inbox", "contacts"] });');
    expect(saved).toContain("{ channelFilter: listChannelFilter, timeFilter: listTimeFilter },");
    expect(saved).toContain("result.contact,");
    expect(saved).toContain("setListChannelFilter(next.channelFilter);");
    expect(saved).toContain("setListTimeFilter(next.timeFilter);");
    expect(saved).not.toContain("refetchContacts();");
  });
});
