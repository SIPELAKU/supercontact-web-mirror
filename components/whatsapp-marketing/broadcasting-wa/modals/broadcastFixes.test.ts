import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CHIP_LIMIT,
  CHOSEN_PAGE_SIZE,
  PICKER_PAGE_SIZE,
  TEMPLATE_PAGE_SIZE,
  loadAllPages,
  onlyResults,
  pickerOptions,
  visibleChips,
} from "./broadcastAudience";
import {
  WHATSAPP_SETTINGS_HREF,
  WHATSAPP_SETUP_PERMISSION,
  hasNoWhatsAppAccount,
} from "../../whatsappAccount";
import { broadcastErrorNote } from "../broadcastStatus";
import { id } from "@/lib/constants/i18n/id";
import { en } from "@/lib/constants/i18n/en";

// WA Broadcast bugs confirmed by BE (29 Dec 2026):
// F2 Edit kept only the chosen recipients among the first 1,000 loaded,
// F3 the pickers filtered one loaded page instead of searching the server,
// F4 without a WhatsApp account the Create window was a dead end,
// F5 the stats search box said it only searched numbers,
// F1 the API's reason for stopping (error_message, API 1.198.1) was not shown.
const read = (path: string) => readFileSync(path, "utf8");
const DIR = "components/whatsapp-marketing/broadcasting-wa/modals/";
const ADD = read(`${DIR}AddBroadcastModal.tsx`);
const EDIT = read(`${DIR}EditBroadcastModal.tsx`);
const PICKERS = read(`${DIR}BroadcastPickers.tsx`);
const CHOSEN = read(`${DIR}useChosenAudience.ts`);
const NOTICE = read("components/whatsapp-marketing/NoWhatsAppAccountNotice.tsx");
const CREATE_TEMPLATE = read("components/whatsapp-marketing/templates/create/CreateTemplateClient.tsx");
const SETTINGS_NAV = read("lib/config/settingsNav.ts");
const STATS = read(`${DIR}ViewBroadcastStatsModal.tsx`);

const row = (n: number) => ({ id: `r${n}` });
const rows = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => row(from + i));

describe("F2: Edit keeps every chosen recipient", () => {
  it("loads every page of a list, one after another", async () => {
    const asked: number[] = [];
    const all = await loadAllPages(async (page) => {
      asked.push(page);
      return { items: rows(page * 10, page * 10 + 1), totalPages: 3 };
    });
    expect(asked).toEqual([1, 2, 3]);
    expect(all.map((r) => r.id)).toEqual(["r10", "r11", "r20", "r21", "r30", "r31"]);
  });

  it("stops after one page when there is only one, and on an empty page", async () => {
    const one: number[] = [];
    await loadAllPages(async (page) => (one.push(page), { items: [row(1)], totalPages: 1 }));
    expect(one).toEqual([1]);

    const empty: number[] = [];
    const none = await loadAllPages(async (page) => (empty.push(page), { items: [], totalPages: 5 }));
    expect(empty).toEqual([1]);
    expect(none).toEqual([]);
  });

  it("reads a draft's recipients in pages of the API's maximum, not all at once", () => {
    expect(CHOSEN_PAGE_SIZE).toBe(1000);
    expect(CHOSEN).toContain("fetchBroadcastRecipients(auth, broadcastId as string, { page, limit: CHOSEN_PAGE_SIZE })");
    expect(CHOSEN).not.toMatch(/is_limit:|'is_limit'|"is_limit"/);
    expect(CHOSEN).not.toContain("fetchAllBroadcastRecipients");
  });

  it("reads them fresh on every opening and never refetches while the window is open", () => {
    expect(CHOSEN).toContain("gcTime: 0");
    expect(CHOSEN).toContain("staleTime: Infinity");
    expect(CHOSEN).toContain("refetchOnWindowFocus: false");
    expect(CHOSEN).toContain("queryKey: ['broadcast-chosen-recipients', broadcastId, version]");
    expect(CHOSEN).toContain("queryKey: ['broadcast-chosen-groups', groupIds.join(','), version]");
  });

  it("loads only the draft's own source: a group draft's contact_ids are its members", () => {
    expect(EDIT).toContain("const chosenContactIds = savedSource === 'recipient' ? broadcast?.contact_ids ?? [] : [];");
    expect(EDIT).toContain("const chosenGroupIds = savedSource === 'broadcast_group' ? broadcast?.broadcast_group_ids ?? [] : [];");
    expect(EDIT).toContain("useChosenRecipients(broadcast?.id, broadcast?.updated_at, open && chosenContactIds.length > 0)");
    expect(EDIT).toContain("useChosenGroups(chosenGroupIds, broadcast?.updated_at, open && chosenGroupIds.length > 0)");
  });

  it("no longer matches the draft to a loaded page", () => {
    expect(EDIT).not.toContain("limit: 1000");
    expect(EDIT).not.toContain("allContacts");
    expect(EDIT).not.toContain("allGroups");
  });

  it("puts the loaded rows in once per opening, so the user's changes stay", () => {
    expect(EDIT).toMatch(/if \(open && chosenRecipients\.data && !filledContacts\.current\) \{\s*filledContacts\.current = true;\s*setSelectedContacts\(chosenRecipients\.data\);/);
    expect(EDIT).toMatch(/if \(open && chosenGroups\.data && !filledGroups\.current\) \{\s*filledGroups\.current = true;\s*setSelectedGroups\(chosenGroups\.data\);/);
    expect(EDIT).toMatch(/if \(!open\) \{\s*filledContacts\.current = false;\s*filledGroups\.current = false;/);
    // The form fields follow the draft only, not every new copy of a list.
    expect(EDIT).toContain("}, [open, broadcast]);");
  });

  it("cannot save before every chosen row is in, or after loading failed", () => {
    expect(EDIT).toContain("if (!broadcast || loadingChosen || chosenFailed) return;");
    const actions = EDIT.slice(EDIT.indexOf("<DialogActions"));
    expect(actions).toContain("disabled={loadingChosen || chosenFailed}");
    expect(actions).toContain("disabled={!templateId || loadingChosen || chosenFailed}");
    expect(EDIT).toContain("{form.chosenLoadFailed}");
    expect(EDIT).toContain("{form.retry}");
  });
});

describe("F3: the pickers search the server", () => {
  it("send the typed text to every list, after a pause", () => {
    expect(PICKERS).toContain("const query = useDebounce(search.trim(), PICKER_SEARCH_DELAY);");
    expect(PICKERS).toMatch(/useWaRecipients\(\{\s*recipient_type: 'whatsapp',\s*page: 1,\s*limit: PICKER_PAGE_SIZE,\s*search: query,/);
    expect(PICKERS).toContain("useGroupBroadcasts({ page: 1, limit: PICKER_PAGE_SIZE, search: query })");
    expect(PICKERS).toContain("{ page: 1, limit: TEMPLATE_PAGE_SIZE, account_id: accountId || undefined, search: query }");
    expect([PICKER_PAGE_SIZE, TEMPLATE_PAGE_SIZE]).toEqual([50, 100]);
  });

  it("are used by both windows instead of lists loaded once", () => {
    for (const code of [ADD, EDIT]) {
      expect(code).toContain("<RecipientPicker");
      expect(code).toContain("<GroupPicker");
      expect(code).toContain("<TemplatePicker");
      expect(code).not.toContain("useWaRecipients");
      expect(code).not.toContain("useGroupBroadcasts");
      expect(code).not.toContain("limit: 1000");
    }
  });

  it("keep the chosen rows among the options but list only the search results", () => {
    const results = [row(1), row(2)];
    const chosen = [row(2), row(9)];
    expect(pickerOptions(results, chosen).map((r) => r.id)).toEqual(["r1", "r2", "r9"]);
    expect(onlyResults(results)(pickerOptions(results, chosen)).map((r) => r.id)).toEqual(["r1", "r2"]);
    expect(PICKERS.match(/filterOptions=\{onlyResults\(results\)\}/g)).toHaveLength(2);
  });

  it("show the first chips and count the rest", () => {
    expect(CHIP_LIMIT).toBe(20);
    const many = visibleChips(rows(1, 25));
    expect(many.shown).toHaveLength(20);
    expect(many.hidden).toBe(5);
    expect(visibleChips(rows(1, 3))).toEqual({ shown: rows(1, 3), hidden: 0 });
    for (const lang of [id, en]) expect(lang.waBroadcasts.form.moreChosen).toContain("{count}");
  });

  it("the template box does not search for the name a pick puts in it", () => {
    expect(PICKERS).toContain("if (reason === 'input' || reason === 'clear') setSearch(next);");
    expect(PICKERS).toContain("onClose={() => setSearch('')}");
    expect(PICKERS).toContain("getOptionDisabled={(option) => option.whatsapp_approval_status !== 'Approved'}");
  });
});

describe("F4: no WhatsApp account", () => {
  it("is known only once the accounts have loaded", () => {
    expect(hasNoWhatsAppAccount({ isPending: true, isError: false })).toBe(false);
    expect(hasNoWhatsAppAccount({ isPending: false, isError: true })).toBe(false);
    expect(hasNoWhatsAppAccount({ isPending: false, isError: false, data: [] })).toBe(true);
    expect(hasNoWhatsAppAccount({ isPending: false, isError: false, data: [{}] })).toBe(false);
  });

  it("links to the WhatsApp settings page only for who may open it", () => {
    expect(SETTINGS_NAV).toContain(`path: "${WHATSAPP_SETTINGS_HREF}",\n    permission: "${WHATSAPP_SETUP_PERMISSION}",`.replace(/\n/g, SETTINGS_NAV.includes("\r\n") ? "\r\n" : "\n"));
    expect(NOTICE).toContain("const canConnect = can(WHATSAPP_SETUP_PERMISSION);");
    expect(NOTICE).toMatch(/canConnect \? \(\s*<Link href=\{WHATSAPP_SETTINGS_HREF\}/);
    expect(NOTICE).toContain("text.askAdmin");
  });

  it("the Create window explains it and cannot send or save", () => {
    expect(ADD).toContain("{noAccount && <NoWhatsAppAccountNotice />}");
    expect(ADD).toContain("disabled={createMutation.isPending || noAccount}");
    expect(ADD).toContain("disabled={!templateId || noAccount}");
    expect(ADD).toContain("{(!templateId && !noAccount) && (");
  });

  it("the Create Template page explains it and cannot create", () => {
    expect(CREATE_TEMPLATE).toContain("{noAccount && <NoWhatsAppAccountNotice />}");
    expect(CREATE_TEMPLATE).toContain("disabled={mutation.isPending || noAccount}");
  });

  it("has the texts in both languages", () => {
    for (const lang of [id, en]) {
      expect(Object.keys(lang.waNoAccount)).toEqual(["title", "description", "connect", "askAdmin"]);
    }
  });
});

describe("F5: the stats search box names what it searches", () => {
  it("says name, number or email", () => {
    expect(id.waBroadcasts.stats.searchRecipients).toBe("Cari nama, nomor, atau email");
    expect(en.waBroadcasts.stats.searchRecipients).toBe("Search name, number or email");
  });
});

describe("F1: the API's reason for stopping is shown", () => {
  it("whenever it has text, also for a Sent broadcast", () => {
    expect(broadcastErrorNote({ status: "Failed", error_message: " Twilio credentials missing " })).toEqual({
      message: "Twilio credentials missing",
      failed: true,
    });
    expect(broadcastErrorNote({ status: "Sent", error_message: "Stopped after 24 hours" })).toEqual({
      message: "Stopped after 24 hours",
      failed: false,
    });
    expect(broadcastErrorNote({ status: "Failed", error_message: null })).toBeNull();
    expect(broadcastErrorNote({ status: "Failed", error_message: "  " })).toBeNull();
    expect(broadcastErrorNote({ status: "Sent" })).toBeNull();
  });

  it("in the Detail window under the status, red for Failed and amber otherwise, in the API's words", () => {
    expect(STATS).toContain("const errorNote = activeBroadcast ? broadcastErrorNote(activeBroadcast) : null;");
    const note = STATS.slice(STATS.indexOf("{errorNote && ("), STATS.indexOf("</Alert>", STATS.indexOf("{errorNote && (")));
    expect(note).toContain("severity={errorNote.failed ? 'error' : 'warning'}");
    expect(note).toContain("{errorNote.failed ? detail.failReason : detail.sendNote}");
    expect(note).toContain("{errorNote.message}");
    expect(STATS.indexOf("{errorNote && (")).toBeGreaterThan(STATS.indexOf("broadcastStatusChip(activeBroadcast.status"));
  });

  it("has the titles in both languages, and the guide says where the reason is", () => {
    for (const lang of [id, en]) {
      expect(lang.waBroadcasts.stats.failReason).toBeTruthy();
      expect(lang.waBroadcasts.stats.sendNote).toBeTruthy();
    }
    expect(id.tour.waBroadcasts.status.body).toContain("Alasannya ada di jendela Detail.");
    expect(en.tour.waBroadcasts.status.body).toContain("The reason is in the Detail window.");
  });
});
