import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DICTIONARIES } from "@/lib/constants/i18n";

// The pieces of "load more contacts as the list scrolls" (API 1.195.0 cursor).
// The page rules are tested in lib/utils/omnichannelContactPages.test.ts; these
// check that the page, the list and the live updates use them.
const read = (path: string) => readFileSync(path, "utf8");
const HOOKS = read("lib/hooks/useOmnichannel.ts");
const REALTIME = read("lib/hooks/useOmnichannelRealtime.ts");
const PAGE = read("components/omnichannel/OmnichannelClient.tsx");
const LIST = read("components/omnichannel/ContactListSidebar.tsx");
const END = read("lib/hooks/useEndOfList.ts");
const CHAT_LIST = read("components/assistant/ChatList.tsx");

const contactsHook = HOOKS.slice(
  HOOKS.indexOf("export function useOmnichannelContacts("),
  HOOKS.indexOf("export function", HOOKS.indexOf("export function useOmnichannelContacts(") + 10),
);

describe("the Omnichannel contact list loads in parts", () => {
  it("asks 50 at a time with the cursor of the last answer, until there is none", () => {
    expect(contactsHook).toContain("useInfiniteQuery({");
    expect(contactsHook).toContain("limit: CONTACTS_PAGE_SIZE,");
    expect(contactsHook).toContain("cursor: pageParam,");
    expect(contactsHook).toContain("initialPageParam: undefined as string | undefined,");
    expect(contactsHook).toContain("getNextPageParam: nextContactCursor,");
  });

  it("keeps every filter in the key, since a cursor only works with its own filters", () => {
    for (const part of ["q,", "channelType ?? 'all',", "activeWithinDays ?? 0,", "status ?? 'all',", "priority ?? 'all',", "assignedToMe ?? false,"]) {
      expect(contactsHook).toContain(part);
    }
  });

  it("shows every loaded contact once, from all pages", () => {
    expect(PAGE).toContain("const filteredContacts = useMemo(() => contactsOf(omnichannelContactsData), [omnichannelContactsData]);");
  });

  it("asks for more only while nothing else is being fetched, and not again after a failure", () => {
    expect(PAGE).toContain("canLoadMore={!!hasMoreContacts && !isFetchingContacts && !isMoreContactsError}");
    expect(PAGE).toContain("onLoadMore={() => fetchMoreContacts()}");
    expect(PAGE).toContain("isLoadingMore={isLoadingMoreContacts}");
    expect(PAGE).toContain("isLoadMoreError={isMoreContactsError && !isLoadingMoreContacts}");
  });

  it("starts again from the first contacts when the API refused the cursor, else asks the next ones again", () => {
    expect(PAGE).toContain(
      "onRetryLoadMore={() => (isCursorRejected(contactsError) ? refetchContacts() : fetchMoreContacts())}",
    );
  });

  it("puts the trigger after the last contact, with the wait and the failure under the list", () => {
    expect(LIST).toContain("const listEnd = useEndOfList(canLoadMore, onLoadMore, { box: listBox, ahead: LOAD_AHEAD });");
    // Measured in the list's own box: at 1366x768 the bottom of this column is below the window,
    // so watching the window never saw the end (found in the browser test).
    expect(LIST).toContain('<div ref={listBox} className="flex-1 overflow-y-auto">');
    expect(LIST).toContain('export const LOAD_AHEAD = "300px";');
    const listShown = LIST.slice(LIST.indexOf(") : contacts.length > 0 ? ("), LIST.indexOf("// No contact at all"));
    const afterRows = listShown.slice(listShown.indexOf("})}"));
    expect(afterRows).toContain("{isLoadingMore && (");
    expect(afterRows).toContain("{text.loadingMore}");
    expect(afterRows).toContain("{isLoadMoreError && (");
    expect(afterRows).toContain("{text.loadMoreFailed}");
    expect(afterRows).toContain("onClick={onRetryLoadMore}");
    expect(afterRows).toContain('<div ref={listEnd} className="h-px" aria-hidden />');
  });
});

describe("a new message while the list is open", () => {
  it("moves its contact to the top of the loaded pages, and reloads the list from the first page", () => {
    expect(REALTIME).toContain("(old) => withContactOnTop(old, data)");
    expect(REALTIME).toContain('queryClient.invalidateQueries({ queryKey: ["omnichannels", "inbox", "contacts"] });');
    // The reload runs after every message: it is what brings a contact that was not loaded yet.
    const handler = REALTIME.slice(REALTIME.indexOf("const handleConversationUpdated"), REALTIME.indexOf("const connect = async"));
    expect(handler).toMatch(/scheduleBackstopInvalidate\(\);\s*\};\s*$/);
  });
});

describe("loading more when the end of a list scrolls into view", () => {
  it("watches the end only while it may load, and stops watching after", () => {
    expect(END).toContain("if (!canLoad || !end.current) return;");
    expect(END).toContain("if (entry.isIntersecting) latestLoad.current();");
    expect(END).toContain("return () => observer.disconnect();");
    expect(END).toContain("}, [canLoad, box, ahead]);");
    expect(END).toContain("{ root: box?.current ?? null, rootMargin: `0px 0px ${ahead} 0px` },");
    expect(END).toContain('{ box, ahead = "0px" }: EndOfListOptions = {},');
  });

  it("is the same helper in the assistant's chat list", () => {
    expect(CHAT_LIST).toContain(
      "const end = useEndOfList(!!hasNextPage && !isFetching && !isFetchNextPageError, () => void fetchNextPage());",
    );
    expect(CHAT_LIST).not.toContain("new IntersectionObserver");
  });
});

describe("the texts of the next contacts", () => {
  it.each(["id", "en"] as const)("say they are loading, or failed with a way to try again (%s)", (language) => {
    const text = DICTIONARIES[language].omnichannel.list;
    expect(text.loadingMore.length).toBeGreaterThan(10);
    expect(text.loadMoreFailed.length).toBeGreaterThan(10);
    expect(text.loadingMore).not.toBe(text.loading);
    expect(text.loadMoreFailed).not.toBe(text.loadFailedTitle);
    expect(text.retry.length).toBeGreaterThan(3);
  });
});
