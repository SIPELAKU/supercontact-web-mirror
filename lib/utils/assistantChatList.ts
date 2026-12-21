// lib/utils/assistantChatList.ts
//
// The list of the user's chats as loaded pages (useAssistantChatList). No React,
// so it is tested on its own (assistantChatList.test.ts).

import type { InfiniteData } from "@tanstack/react-query";
import type { AssistantChatItem, AssistantChatPage } from "@/lib/api/assistant";

export const MAX_CHAT_TITLE = 100;
// How long a click waits for a second one.
export const DOUBLE_CLICK_MS = 250;

export type ChatPages = InfiniteData<AssistantChatPage>;

export function nextChatPage(last: AssistantChatPage): number | undefined {
  return last.page < last.total_pages ? last.page + 1 : undefined;
}

/** Every chat loaded, once: one that was used meanwhile moves to another page. */
export function chatsOf(pages: ChatPages | undefined): AssistantChatItem[] {
  const byId = new Map<string, AssistantChatItem>();
  for (const page of pages?.pages ?? []) {
    for (const chat of page.sessions ?? []) if (!byId.has(chat.id)) byId.set(chat.id, chat);
  }
  return Array.from(byId.values());
}

function changeChats(
  pages: ChatPages | undefined,
  change: (chats: AssistantChatItem[]) => AssistantChatItem[],
): ChatPages | undefined {
  return pages && { ...pages, pages: pages.pages.map((page) => ({ ...page, sessions: change(page.sessions ?? []) })) };
}

export function withTitle(pages: ChatPages | undefined, id: string, title: string | null): ChatPages | undefined {
  return changeChats(pages, (chats) => chats.map((chat) => (chat.id === id ? { ...chat, title } : chat)));
}

export function withoutChat(pages: ChatPages | undefined, id: string): ChatPages | undefined {
  return changeChats(pages, (chats) => chats.filter((chat) => chat.id !== id));
}

/** One click opens a chat, two rename it. Opening closes the list, so a click
 *  waits until no second one can follow. `count` is the click event's `detail`:
 *  0 for the keyboard, which opens at once. */
export function createChatClicks() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const cancel = () => clearTimeout(timer);
  return {
    cancel,
    click(count: number, open: () => void, rename: () => void) {
      cancel();
      if (count === 0) open();
      else if (count === 1) timer = setTimeout(open, DOUBLE_CLICK_MS);
      else rename();
    },
  };
}

/** The name to save; null when there is nothing to save. */
export function newTitle(typed: string, before: string | null): string | null {
  const title = typed.trim().replace(/\s+/g, " ").slice(0, MAX_CHAT_TITLE).trimEnd();
  return title && title !== before ? title : null;
}
