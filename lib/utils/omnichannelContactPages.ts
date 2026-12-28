// lib/utils/omnichannelContactPages.ts
//
// The Omnichannel contact list as loaded pages (useOmnichannelContacts): the
// first contacts, then more each time the end of the list scrolls into view.
// No React, so it is tested on its own (omnichannelContactPages.test.ts).

import type { InfiniteData } from "@tanstack/react-query";
import type { OmnichannelContact, OmnichannelContactsResponse } from "@/lib/types/omnichannel";

// Contacts per request, agreed with BE (the API's default is 20, its most 100).
export const CONTACTS_PAGE_SIZE = 50;

// The page param is the cursor (useInfiniteQuery types it as unknown in its data).
export type ContactPages = InfiniteData<OmnichannelContactsResponse>;

/**
 * The cursor of the next contacts. None when the list is complete, and none
 * from an API older than 1.195.0, which sends no next_cursor: the list then
 * stops after its first contacts.
 */
export function nextContactCursor(last: OmnichannelContactsResponse): string | undefined {
  return last.next_cursor || undefined;
}

/**
 * Every loaded contact, once, in list order. A contact whose last activity
 * went back (a conversation deleted) can come again on a later page: the
 * first one stays.
 */
export function contactsOf(pages: ContactPages | undefined): OmnichannelContact[] {
  const byKey = new Map<string, OmnichannelContact>();
  for (const page of pages?.pages ?? []) {
    for (const contact of page.contacts ?? []) {
      if (!byKey.has(contact.inbox_key)) byKey.set(contact.inbox_key, contact);
    }
  }
  return Array.from(byKey.values());
}

export interface ContactMessagePush {
  inbox_key?: string;
  contact_id?: string;
  last_message_at?: string;
  last_message_preview?: string;
  unread_count?: number;
}

/**
 * A new message: its contact goes to the top of the list with the new
 * values. A contact that is not loaded yet is left to the reload that every
 * message also starts (useOmnichannelRealtime), because the next pages will
 * never bring it: it now sorts before them. Then the same object comes back.
 */
export function withContactOnTop(
  pages: ContactPages | undefined,
  push: ContactMessagePush,
): ContactPages | undefined {
  if (!pages || pages.pages.length === 0) return pages;
  const matches = (contact: OmnichannelContact) =>
    (!!push.inbox_key && contact.inbox_key === push.inbox_key) ||
    (!!push.contact_id && contact.contact_id === push.contact_id);

  const pageIndex = pages.pages.findIndex((page) => (page.contacts ?? []).some(matches));
  if (pageIndex === -1) return pages;
  const found = pages.pages[pageIndex].contacts.find(matches)!;

  const moved: OmnichannelContact = {
    ...found,
    ...(push.last_message_at !== undefined && { last_message_at: push.last_message_at }),
    ...(push.last_message_preview !== undefined && { last_message_preview: push.last_message_preview }),
    ...(push.unread_count !== undefined && { unread_count: push.unread_count }),
  };

  const nextPages = pages.pages.map((page) => ({
    ...page,
    contacts: (page.contacts ?? []).filter((contact) => !matches(contact)),
  }));
  nextPages[0] = { ...nextPages[0], contacts: [moved, ...nextPages[0].contacts] };
  return { ...pages, pages: nextPages };
}

/**
 * The API refused the cursor (400 with details.field "cursor"): it is damaged
 * or was made for other filters. Asking again from the first contacts is the
 * only way on.
 */
export function isCursorRejected(error: unknown): boolean {
  const details = (error as { error?: { details?: { field?: unknown } } } | null)?.error?.details;
  return details?.field === "cursor";
}
