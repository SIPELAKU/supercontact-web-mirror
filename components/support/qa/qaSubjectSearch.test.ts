import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { searchQaSubjects, QA_SUBJECT_SEARCH_MAX, type QaSubjectItem } from "@/lib/api/qa";
import { previousListOfSameType, QA_SUBJECT_LIMIT } from "@/lib/hooks/useQa";
import { optionsWithPicked, searchAfterInput, subjectDetails, subjectLabel, subjectTitle } from "./qaSubjects";
import { id } from "@/lib/constants/i18n/id";
import { en } from "@/lib/constants/i18n/en";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8").replace(/\r\n/g, "\n");
const FORM = read("components/support/qa/QaReviewFormDialog.tsx");
const PICKER = read("components/support/qa/QaSubjectPicker.tsx");
const HOOK = read("lib/hooks/useQa.ts");

const ticket: QaSubjectItem = {
  id: "11111111-1111-4111-8111-111111111111",
  subject_type: "ticket",
  code: "TCK-0012",
  title: "Barang belum sampai",
  contact_name: "Pelanggan A",
  agent_name: "Agen B",
  created_at: "2026-12-30T07:05:00Z",
};
const conversation: QaSubjectItem = {
  id: "22222222-2222-4222-8222-222222222222",
  subject_type: "conversation",
  title: "Halo, mau tanya harga",
  contact_name: "Pengunjung C",
  channel_type: "web_widget",
  agent_name: null,
  created_at: "2026-12-29T03:00:00Z",
};

describe("the API call", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  const stub = (body: unknown, status = 200) => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.test");
    const mock = vi.fn(async (..._args: unknown[]) => new Response(JSON.stringify(body), { status }));
    vi.stubGlobal("fetch", mock);
    return mock;
  };
  const urlOf = (mock: ReturnType<typeof stub>) => new URL(String(mock.mock.calls[0][0]));

  it("asks for the subject type, the search and how many", async () => {
    const mock = stub({ success: true, data: [ticket] });
    const items = await searchQaSubjects("t", { subject_type: "ticket", q: "  TCK-0012  ", limit: 20 });
    const url = urlOf(mock);
    expect(url.pathname).toBe("/support/qa/subjects");
    expect(url.searchParams.get("subject_type")).toBe("ticket");
    expect(url.searchParams.get("q")).toBe("TCK-0012");
    expect(url.searchParams.get("limit")).toBe("20");
    expect(items).toEqual([ticket]);
  });

  it("no search: no q, so the newest come", async () => {
    const mock = stub({ success: true, data: [] });
    await searchQaSubjects("t", { subject_type: "conversation", q: "   " });
    const url = urlOf(mock);
    expect(url.searchParams.has("q")).toBe(false);
    expect(url.searchParams.get("subject_type")).toBe("conversation");
  });

  it("cuts the search at what the API accepts", async () => {
    const mock = stub({ success: true, data: [] });
    await searchQaSubjects("t", { subject_type: "ticket", q: "x".repeat(250) });
    expect(urlOf(mock).searchParams.get("q")).toHaveLength(QA_SUBJECT_SEARCH_MAX);
    expect(QA_SUBJECT_SEARCH_MAX).toBe(200);
  });

  it("a failure passes the API's message on", async () => {
    stub({ success: false, message: "Permission denied" }, 403);
    await expect(searchQaSubjects("t", { subject_type: "ticket" })).rejects.toThrow("Permission denied");
  });

  it("an odd answer gives an empty list", async () => {
    stub({ success: true, data: null });
    await expect(searchQaSubjects("t", { subject_type: "ticket" })).resolves.toEqual([]);
  });
});

describe("the list in the form", () => {
  it("lists 20 at once, each subject type and search cached on its own", () => {
    expect(QA_SUBJECT_LIMIT).toBe(20);
    expect(HOOK).toContain('queryKey: ["qa-subjects", subjectType, q.trim()],');
    expect(HOOK).toContain("limit: QA_SUBJECT_LIMIT");
  });

  it("keeps the last list while searching, never one of the other subject type", () => {
    const list = [ticket];
    expect(previousListOfSameType("ticket", list, ["qa-subjects", "ticket", "tck"])).toBe(list);
    expect(previousListOfSameType("conversation", list, ["qa-subjects", "ticket", "tck"])).toBeUndefined();
    expect(previousListOfSameType("ticket", list, undefined)).toBeUndefined();
    expect(HOOK).toContain("previousListOfSameType(subjectType, previous, previousQuery?.queryKey)");
  });

  it("typing searches; picking (which fills the field) does not; clearing goes back to the newest", () => {
    expect(searchAfterInput("", "tck", "input")).toBe("tck");
    expect(searchAfterInput("tck", "TCK-0012 · Barang belum sampai", "reset")).toBe("tck");
    expect(searchAfterInput("tck", "", "reset")).toBe("");
    expect(searchAfterInput("tck", "", "clear")).toBe("");
    expect(searchAfterInput("tck", "anything", "clear")).toBe("");
  });

  it("the picked subject stays in the list while another search shows", () => {
    expect(optionsWithPicked(ticket, [conversation])).toEqual([ticket, conversation]);
    expect(optionsWithPicked(ticket, [ticket, conversation])).toEqual([ticket, conversation]);
    expect(optionsWithPicked(null, [conversation])).toEqual([conversation]);
  });

  it("the API searches: the list is not filtered again by the field's text", () => {
    expect(PICKER).toContain("filterOptions={(all) => all}");
    expect(PICKER).toContain("useDebounce(query, 300)");
  });
});

describe("how a subject reads", () => {
  it("a ticket: number and title; a conversation: its title", () => {
    expect(subjectTitle(ticket, "(tanpa judul)")).toBe("TCK-0012 · Barang belum sampai");
    expect(subjectTitle(conversation, "(tanpa judul)")).toBe("Halo, mau tanya harga");
    expect(subjectTitle({ ...conversation, title: "  " }, "(tanpa judul)")).toBe("(tanpa judul)");
    expect(subjectTitle({ ...ticket, title: null }, "(no title)")).toBe("TCK-0012 · (no title)");
  });

  it("the field shows who it is with too", () => {
    expect(subjectLabel(ticket, "-")).toBe("TCK-0012 · Barang belum sampai · Pelanggan A");
    expect(subjectLabel({ ...ticket, contact_name: null }, "-")).toBe("TCK-0012 · Barang belum sampai");
  });

  it("second line: customer, channel, agent, date", () => {
    const opts = { channels: id.workspace.channels, agent: id.qa.form.subjectAgent, locale: "id-ID" };
    const line = subjectDetails(ticket, opts);
    expect(line.startsWith("Pelanggan A · Agen: Agen B · ")).toBe(true);
    expect(line).toContain("2026");
    expect(subjectDetails(conversation, opts).startsWith("Pengunjung C · Web Widget · ")).toBe(true);
  });

  it("a channel this build does not know shows as the API sends it", () => {
    const opts = { channels: en.workspace.channels, agent: en.qa.form.subjectAgent, locale: "en-US" };
    expect(subjectDetails({ ...conversation, channel_type: "telegram", created_at: null }, opts)).toBe("Pengunjung C · telegram");
  });

  it("nothing known: an empty second line; a broken date is left out", () => {
    const opts = { channels: id.workspace.channels, agent: id.qa.form.subjectAgent, locale: "id-ID" };
    expect(subjectDetails({ id: "x", subject_type: "ticket" }, opts)).toBe("");
    expect(subjectDetails({ id: "x", subject_type: "ticket", created_at: "not a date" }, opts)).toBe("");
  });
});

describe("the New review form", () => {
  it("searches instead of asking for a pasted ID", () => {
    expect(FORM).toContain("<QaSubjectPicker");
    expect(FORM).not.toContain("subjectIdHint");
    expect(FORM).not.toContain("subjectIdPlaceholder");
  });

  it("the picked subject's id is what is saved", () => {
    expect(FORM).toContain("setSubjectId(picked?.id ?? \"\");");
    expect(FORM).toContain("subject_id: trimmedSubject,");
  });

  it("changing the subject type clears the pick (a ticket is no conversation)", () => {
    expect(FORM).toMatch(/setSubjectType\(e\.target\.value as QaSubjectType\);\s*setSubject\(null\);\s*setSubjectId\(""\);/);
    expect(FORM).toContain("key={subjectType}");
  });

  it("asks to pick one when none is picked", () => {
    expect(FORM).toContain("description: lockSubject ? toasts.subjectId : toasts.pickSubject[subjectType],");
    expect(id.qa.toasts.pickSubject).toEqual({ ticket: "Pilih tiket dulu.", conversation: "Pilih percakapan dulu." });
  });

  it("opened from a ticket or a conversation: the subject stays fixed, as before", () => {
    expect(FORM).toMatch(/\{lockSubject \? \(\s*<div className="space-y-1 sm:col-span-2">\s*<label[^>]*>\{text\.subjectId\}<\/label>\s*<AppInput isBgWhite fullWidth value=\{subjectId\} disabled \/>/);
  });

  it("only searches while the form is open; the pick is cleared on every open", () => {
    expect(FORM).toContain("enabled={isOpen}");
    expect(FORM.match(/setSubject\(null\);/g)?.length).toBeGreaterThanOrEqual(3);
  });

  it("texts in both languages", () => {
    for (const dict of [id, en]) {
      const form = dict.qa.form;
      expect(form.subject).toBeTruthy();
      expect(form.subjectSearch.ticket).toBeTruthy();
      expect(form.subjectSearch.conversation).toBeTruthy();
      expect(form.subjectNoMatch.ticket).toBeTruthy();
      expect(form.subjectAgent).toContain("{agent}");
    }
  });
});
