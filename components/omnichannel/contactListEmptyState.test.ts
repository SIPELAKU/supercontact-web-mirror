import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createSearchDraft } from "@/components/ui/super-table/components/searchDraft";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { formatText, navLabel } from "@/lib/utils/language";
import { contactListEmptyState } from "./contactListEmptyState";

const LIST_CODE = readFileSync("components/omnichannel/ContactListSidebar.tsx", "utf8");
const PAGE_CODE = readFileSync("components/omnichannel/OmnichannelClient.tsx", "utf8");

const state = (search: string, channelFilter = "all", timeFilter = 0, isError = false) =>
  contactListEmptyState({ isError, searchTerm: search, channelFilter, timeFilter });

describe("what the Omnichannel contact list says when it shows nobody", () => {
  it("says the company has no contact only without a search, a channel tab or a time window", () => {
    expect(state("")).toBe("none");
    expect(state("", "whatsapp")).toBe("filtered");
    expect(state("", "all", 7)).toBe("filtered");
    expect(state("", "email", 30)).toBe("filtered");
  });

  it("says how contacts reach the SMS tab when it is empty, without a search or a window", () => {
    expect(state("", "sms")).toBe("sms");
    expect(state("", "sms", 7)).toBe("filtered");
    expect(state("Budi", "sms")).toBe("searchFiltered");
  });

  it("names the search, and says when a tab or a window narrowed it", () => {
    expect(state("Budi")).toBe("search");
    expect(state("Budi", "whatsapp")).toBe("searchFiltered");
    expect(state("Budi", "all", 1)).toBe("searchFiltered");
  });

  it("says the list failed, whatever was asked", () => {
    for (const [search, channel, days] of [["", "all", 0], ["Budi", "sms", 7]] as const) {
      expect(state(search, channel, days, true)).toBe("error");
    }
  });

  it("is chosen in the list from what the list was asked for, and marks where the guide says contacts appear", () => {
    expect(LIST_CODE).toContain("contactListEmptyState({ isError, searchTerm, channelFilter, timeFilter })");
    expect(LIST_CODE).toContain('data-tour={emptyState === "none" ? "omni-empty" : undefined}');
    // A failed list offers to ask again, the others to add a contact.
    expect(LIST_CODE).toContain('{ label: text.retry, onClick: onRetry, icon: <RefreshCw /> }');
    expect(PAGE_CODE).toContain("isError={isContactsError}");
    expect(PAGE_CODE).toContain("onRetry={() => refetchContacts()}");
    // While it is asked again, the wait shows instead of the old error, but not over contacts
    // already shown (only the next ones failed: contactPaging.test.ts).
    expect(PAGE_CODE).toContain(
      "isLoading={isLoadingContacts || (isContactsError && isFetchingContacts && filteredContacts.length === 0)}",
    );
  });

  it.each(["id", "en"] as const)("has a text of its own for each case, with the app's names (%s)", (language) => {
    const dictionary = DICTIONARIES[language];
    const list = dictionary.omnichannel.list;
    const searched = formatText(list.emptyTitle, { search: "Budi" });
    const texts = {
      none: [list.noContactsTitle, list.noContactsDescription],
      search: [searched, list.emptyDescription],
      searchFiltered: [searched, list.emptySearchFilteredDescription],
      filtered: [list.emptyFilteredTitle, list.emptyFilteredDescription],
      sms: [list.emptySmsTitle, list.emptySmsDescription],
      error: [list.loadFailedTitle, list.loadFailed],
    };
    for (const [title, description] of Object.values(texts)) {
      expect(title.trim()).not.toBe("");
      expect(description.trim()).not.toBe("");
      expect(`${title} ${description}`).not.toContain('""');
    }
    // Search and search-in-a-tab share their title only.
    expect(new Set(Object.values(texts).map(([, description]) => description)).size).toBe(6);
    expect(new Set(Object.values(texts).map(([title]) => title)).size).toBe(5);
    // The SMS tab: contacts come by sending an SMS, and none can be started here.
    expect(list.emptySmsTitle).toContain(list.channels.sms);
    expect(list.emptySmsDescription).toContain(list.channels.sms);
    expect(LIST_CODE).toContain("sms: { title: text.emptySmsTitle, description: text.emptySmsDescription },");
    expect(searched).toContain('"Budi"');

    // The tabs that remove the filters, by the names they carry.
    for (const description of [list.emptyFilteredDescription, list.emptySearchFilteredDescription]) {
      expect(description).toContain(list.channels.all);
      expect(description).toContain(list.periods.all);
    }
    // Every contact of the company is listed, and inbound messages add new people.
    const menu = navLabel(dictionary, "Contacts");
    expect(list.noContactsDescription).toContain(language === "id" ? `menu ${menu}` : `${menu} menu`);
    for (const channel of [list.channels.whatsapp, list.channels.sms]) {
      expect(list.noContactsDescription).toContain(channel);
    }
    expect(list.noContactsDescription.toLowerCase()).toContain(list.channels.email.toLowerCase());
    expect(list.retry.trim()).not.toBe("");
  });
});

describe("the Omnichannel search", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("asks the server one second after typing pauses, the text a page link sets at once", () => {
    expect(LIST_CODE).toContain("export const SEARCH_DELAY = 1000;");
    expect(LIST_CODE).toContain("searchDraft.type(e.target.value, SEARCH_DELAY, onSearchChange);");
    expect(LIST_CODE).toContain("value={typedSearch}");
    expect(LIST_CODE).toContain("if (searchDraft.receive(searchTerm)) setTypedSearch(searchTerm);");
    expect(PAGE_CODE).toContain("onSearchChange={setSearchTerm}");
    // A link to a conversation searches for its contact straight away.
    expect(PAGE_CODE).toContain("setSearchTerm(identifier);");
  });

  it("sends one request for a name typed key by key", () => {
    vi.useFakeTimers();
    const sent: string[] = [];
    const draft = createSearchDraft("");
    let typed = "";
    for (const key of "Budi Santoso") {
      typed += key;
      draft.type(typed, 1000, (text) => sent.push(text));
      vi.advanceTimersByTime(300);
    }
    expect(sent).toEqual([]);
    vi.advanceTimersByTime(700);
    expect(sent).toEqual(["Budi Santoso"]);
  });

  it("drops what was still being typed when a link sets the search", () => {
    vi.useFakeTimers();
    const sent: string[] = [];
    const draft = createSearchDraft("");
    draft.type("Bud", 1000, (text) => sent.push(text));
    expect(draft.receive("628000000001")).toBe(true);
    vi.advanceTimersByTime(2000);
    expect(sent).toEqual([]);
    // Its own text coming back from the page does not overwrite the field.
    draft.type("Budi", 1000, (text) => sent.push(text));
    vi.advanceTimersByTime(1000);
    expect(draft.receive("Budi")).toBe(false);
  });
});
