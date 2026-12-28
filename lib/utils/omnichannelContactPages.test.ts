import { describe, expect, it } from "vitest";
import type { OmnichannelContact, OmnichannelContactsResponse } from "@/lib/types/omnichannel";
import {
  CONTACTS_PAGE_SIZE,
  contactsOf,
  isCursorRejected,
  nextContactCursor,
  withContactOnTop,
  type ContactPages,
} from "./omnichannelContactPages";

const contact = (name: string, extra: Partial<OmnichannelContact> = {}): OmnichannelContact => ({
  inbox_key: `contact:${name}`,
  contact_id: name,
  display_name: name,
  primary_identifier: name,
  channel_types: ["whatsapp"],
  unread_count: 0,
  is_frequent: false,
  last_message_at: "2026-12-28T08:00:00Z",
  last_message_preview: `Halo dari ${name}`,
  ...extra,
});

const page = (names: string[], next_cursor: string | null = null): OmnichannelContactsResponse => ({
  contacts: names.map((name) => contact(name)),
  total: 120,
  page: 1,
  limit: CONTACTS_PAGE_SIZE,
  next_cursor,
});

const pages = (...list: OmnichannelContactsResponse[]): ContactPages => ({
  pages: list,
  pageParams: list.map((_, index) => (index === 0 ? undefined : `cursor-${index}`)),
});

const names = (list: OmnichannelContact[]) => list.map((item) => item.display_name);

// A deep copy that throws on any write, to prove nothing is changed in place.
function frozen<T>(value: T): T {
  const copy = structuredClone(value);
  const freeze = (item: unknown) => {
    if (item && typeof item === "object") {
      Object.values(item).forEach(freeze);
      Object.freeze(item);
    }
  };
  freeze(copy);
  return copy;
}

describe("asking the API for the next Omnichannel contacts", () => {
  it("asks 50 at a time, as agreed with BE", () => {
    expect(CONTACTS_PAGE_SIZE).toBe(50);
  });

  it("goes on with the cursor the API gave", () => {
    expect(nextContactCursor(page(["Budi"], "eyJmIjoiYWJjIn0"))).toBe("eyJmIjoiYWJjIn0");
  });

  it("stops when the list is complete, and never sends an empty cursor (the API refuses one)", () => {
    expect(nextContactCursor(page(["Budi"], null))).toBeUndefined();
    expect(nextContactCursor(page(["Budi"], ""))).toBeUndefined();
  });

  it("stops after the first contacts on an API older than 1.195.0, which sends no next_cursor", () => {
    const old: OmnichannelContactsResponse = { contacts: [contact("Budi")], total: 120, page: 1, limit: 50 };
    expect(nextContactCursor(old)).toBeUndefined();
  });
});

describe("the contacts the list shows from its loaded pages", () => {
  it("shows nothing before anything loaded", () => {
    expect(contactsOf(undefined)).toEqual([]);
  });

  it("shows the pages one after another, in the API's order", () => {
    const list = contactsOf(pages(page(["Budi", "Rina"], "c1"), page(["Dedi", "Sari"])));
    expect(names(list)).toEqual(["Budi", "Rina", "Dedi", "Sari"]);
  });

  it("shows a contact once when it comes again on a later page (its activity went back)", () => {
    const list = contactsOf(pages(page(["Budi", "Rina"], "c1"), page(["Rina", "Dedi"])));
    expect(names(list)).toEqual(["Budi", "Rina", "Dedi"]);
  });

  it("keeps two people with the same name apart (they differ by inbox_key)", () => {
    const twin = contact("Budi", { inbox_key: "contact:budi-2", contact_id: "budi-2" });
    const list = contactsOf(pages({ ...page(["Budi"]), contacts: [contact("Budi"), twin] }));
    expect(list).toHaveLength(2);
  });
});

describe("a new message while the list is open", () => {
  const push = {
    inbox_key: "contact:Dedi",
    last_message_at: "2026-12-28T09:30:00Z",
    last_message_preview: "Jadi pesan 3 unit",
    unread_count: 2,
  };

  it("brings its contact from a later page to the top, with the new message", () => {
    const before = frozen(pages(page(["Budi", "Rina"], "c1"), page(["Dedi", "Sari"])));
    const after = withContactOnTop(before, push)!;
    expect(names(contactsOf(after))).toEqual(["Dedi", "Budi", "Rina", "Sari"]);
    const dedi = after.pages[0].contacts[0];
    expect(dedi.last_message_preview).toBe("Jadi pesan 3 unit");
    expect(dedi.last_message_at).toBe("2026-12-28T09:30:00Z");
    expect(dedi.unread_count).toBe(2);
    // What the message did not say stays as it was.
    expect(dedi.display_name).toBe("Dedi");
    expect(dedi.channel_types).toEqual(["whatsapp"]);
    // Taken off its old page, so it is not there twice.
    expect(names(after.pages[1].contacts)).toEqual(["Sari"]);
  });

  it("keeps the cursors, so the next contacts still start after the last loaded one", () => {
    const before = pages(page(["Budi"], "c1"), page(["Dedi"], "c2"));
    const after = withContactOnTop(before, push)!;
    expect(after.pageParams).toEqual(before.pageParams);
    expect(after.pages.map((item) => item.next_cursor)).toEqual(["c1", "c2"]);
  });

  it("finds the contact by contact_id when the message has no inbox_key", () => {
    const after = withContactOnTop(pages(page(["Budi", "Dedi"])), { contact_id: "Dedi", unread_count: 1 })!;
    expect(names(contactsOf(after))).toEqual(["Dedi", "Budi"]);
    expect(after.pages[0].contacts[0].unread_count).toBe(1);
  });

  it("updates a contact that is already at the top in place", () => {
    const after = withContactOnTop(pages(page(["Dedi", "Budi"])), push)!;
    expect(names(contactsOf(after))).toEqual(["Dedi", "Budi"]);
    expect(after.pages[0].contacts[0].last_message_preview).toBe("Jadi pesan 3 unit");
  });

  it("leaves the list as it is for a contact not loaded yet (the reload brings it)", () => {
    const before = pages(page(["Budi", "Rina"], "c1"));
    expect(withContactOnTop(before, { inbox_key: "contact:Yoshida", unread_count: 1 })).toBe(before);
    expect(withContactOnTop(before, {})).toBe(before);
    expect(withContactOnTop(undefined, push)).toBeUndefined();
  });
});

describe("a cursor the API refused", () => {
  it("is recognised from the API's error (400, details.field cursor)", () => {
    const refused = {
      success: false,
      data: null,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid cursor: it was issued for different filters. Reload the list and page again.",
        details: { field: "cursor" },
      },
    };
    expect(isCursorRejected(refused)).toBe(true);
  });

  it("is not any other failure, which is simply asked again", () => {
    expect(isCursorRejected({ success: false, error: { code: "VALIDATION_ERROR", details: { field: "limit" } } })).toBe(false);
    expect(isCursorRejected({ success: false, error: { code: "INTERNAL_ERROR", details: null } })).toBe(false);
    expect(isCursorRejected(new Error("UNAUTHORIZED"))).toBe(false);
    expect(isCursorRejected(new TypeError("Failed to fetch"))).toBe(false);
    expect(isCursorRejected(null)).toBe(false);
    expect(isCursorRejected(undefined)).toBe(false);
  });
});
