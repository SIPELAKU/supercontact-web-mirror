import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AssistantChatItem, AssistantChatPage } from "@/lib/api/assistant";
import {
  type ChatPages,
  chatsOf,
  createChatClicks,
  DOUBLE_CLICK_MS,
  MAX_CHAT_TITLE,
  newTitle,
  nextChatPage,
  withoutChat,
  withTitle,
} from "./assistantChatList";

const chat = (id: string, title: string | null = id): AssistantChatItem => ({
  id,
  title,
  last_message_at: "2026-12-21T03:00:00Z",
  is_open: false,
});

const page = (number: number, sessions: AssistantChatItem[], total_pages = 2): AssistantChatPage => ({
  sessions,
  total: 4,
  page: number,
  limit: 2,
  total_pages,
});

const pages = (...list: AssistantChatPage[]): ChatPages => ({ pages: list, pageParams: list.map((item) => item.page) });

describe("nextChatPage", () => {
  it("is the one after, until the last", () => {
    expect(nextChatPage(page(1, []))).toBe(2);
    expect(nextChatPage(page(2, []))).toBeUndefined();
  });

  it("an empty list has none", () => {
    expect(nextChatPage(page(1, [], 0))).toBeUndefined();
  });
});

describe("chatsOf", () => {
  it("puts the pages after each other", () => {
    const list = chatsOf(pages(page(1, [chat("a"), chat("b")]), page(2, [chat("c")])));
    expect(list.map((item) => item.id)).toEqual(["a", "b", "c"]);
  });

  it("a chat on two pages shows once, where it came first", () => {
    const list = chatsOf(pages(page(1, [chat("a", "baru"), chat("b")]), page(2, [chat("a", "lama"), chat("c")])));
    expect(list.map((item) => item.title)).toEqual(["baru", "b", "c"]);
  });

  it("nothing loaded yet is an empty list", () => {
    expect(chatsOf(undefined)).toEqual([]);
    expect(chatsOf(pages(page(1, [])))).toEqual([]);
  });
});

describe("changing the list", () => {
  const loaded = pages(page(1, [chat("a"), chat("b")]), page(2, [chat("c")]));

  it("renames one, and puts the old name back", () => {
    const renamed = withTitle(loaded, "c", "Urusan Budi");
    expect(chatsOf(renamed).map((item) => item.title)).toEqual(["a", "b", "Urusan Budi"]);
    expect(withTitle(renamed, "c", "c")).toEqual(loaded);
  });

  it("takes one off", () => {
    expect(chatsOf(withoutChat(loaded, "b")).map((item) => item.id)).toEqual(["a", "c"]);
  });

  it("a chat that is not there, or no list, changes nothing", () => {
    expect(withTitle(loaded, "x", "y")).toEqual(loaded);
    expect(withoutChat(loaded, "x")).toEqual(loaded);
    expect(withTitle(undefined, "a", "y")).toBeUndefined();
    expect(withoutChat(undefined, "a")).toBeUndefined();
  });
});

describe("newTitle", () => {
  it("is what was typed, on one line", () => {
    expect(newTitle("  Urusan \n  Budi ", "lama")).toBe("Urusan Budi");
    expect(newTitle("Baru", null)).toBe("Baru");
  });

  it("empty or unchanged: nothing to save", () => {
    expect(newTitle("", "lama")).toBeNull();
    expect(newTitle("   ", "lama")).toBeNull();
    expect(newTitle(" lama ", "lama")).toBeNull();
  });

  it("is never longer than the server takes", () => {
    expect(newTitle("a".repeat(MAX_CHAT_TITLE), "")).toHaveLength(MAX_CHAT_TITLE);
    expect(newTitle("a".repeat(MAX_CHAT_TITLE + 1), "")).toHaveLength(MAX_CHAT_TITLE);
  });
});

describe("clicks on a chat", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const setup = () => ({ clicks: createChatClicks(), open: vi.fn(), rename: vi.fn() });

  it("one click opens it, once no second one can follow", () => {
    const { clicks, open, rename } = setup();
    clicks.click(1, open, rename);
    vi.advanceTimersByTime(DOUBLE_CLICK_MS - 1);
    expect(open).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(open).toHaveBeenCalledTimes(1);
    expect(rename).not.toHaveBeenCalled();
  });

  it("two clicks rename it and never open it", () => {
    const { clicks, open, rename } = setup();
    clicks.click(1, open, rename);
    vi.advanceTimersByTime(DOUBLE_CLICK_MS - 50);
    clicks.click(2, open, rename);
    vi.advanceTimersByTime(DOUBLE_CLICK_MS * 4);
    expect(rename).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
  });

  it("the keyboard opens it at once", () => {
    const { clicks, open, rename } = setup();
    clicks.click(0, open, rename);
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("two chats clicked quickly: only the last one opens", () => {
    const { clicks, open, rename } = setup();
    const openLast = vi.fn();
    clicks.click(1, open, rename);
    clicks.click(1, openLast, rename);
    vi.advanceTimersByTime(DOUBLE_CLICK_MS);
    expect(open).not.toHaveBeenCalled();
    expect(openLast).toHaveBeenCalledTimes(1);
  });

  it("a cancelled click opens nothing", () => {
    const { clicks, open, rename } = setup();
    clicks.click(1, open, rename);
    clicks.cancel();
    vi.advanceTimersByTime(DOUBLE_CLICK_MS);
    expect(open).not.toHaveBeenCalled();
  });
});
