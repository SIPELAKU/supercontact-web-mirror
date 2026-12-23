import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { SETTABLE_STATUSES, canEditContent, deleteDescription, phoneErrorText } from "./magnetRules";

// The fixes agreed with BE on 23 Dec 2026 ("bug fixing/TASK_2026_12_22_BE_smart_capture_bugs.md").
const read = (file: string) => readFileSync(file, "utf8");
const STATUS_WINDOW = read("components/modal/BulkUpdateStatusModal.tsx");
const HEADER = read("components/smart-capture/detail/sections/DetailHeader.tsx");
const DETAIL = read("components/smart-capture/detail/SmartCaptureDetailClient.tsx");
const LIST = read("components/smart-capture/LeadMagnetsTable.tsx");
const LEADS = read("components/smart-capture/detail/sections/CapturedLeadsTable.tsx");
const LANGUAGES = ["id", "en"] as const;

describe("the status window (F2)", () => {
  it("offers what PATCH /smart-captures/status accepts: Active and Inactive, no Archived", () => {
    expect(SETTABLE_STATUSES).toEqual(["Active", "Inactive"]);
    expect(STATUS_WINDOW).toContain("SETTABLE_STATUSES.map(");
    expect(STATUS_WINDOW).not.toContain("Archived");
  });

  it.each(LANGUAGES)("has a label for each of them and nothing else (%s)", (language) => {
    expect(Object.keys(DICTIONARIES[language].smartCapture.statusDialog.statuses)).toEqual([...SETTABLE_STATUSES]);
  });
});

describe("editing a magnet (F3)", () => {
  it("is for a Draft only: the API locks Active and Inactive", () => {
    expect(canEditContent("Draft")).toBe(true);
    expect(canEditContent("Active")).toBe(false);
    expect(canEditContent("Inactive")).toBe(false);
  });

  it("shows the detail page's Edit button only when allowed, and the lock note otherwise", () => {
    expect(HEADER).toMatch(/const canEdit = canEditContent\(status\)/);
    expect(HEADER).toMatch(/\{canEdit && \(\s*<AppButton\s+onClick=\{onEdit\}/);
    expect(HEADER).toMatch(/\{!canEdit && \([\s\S]*?text\.detail\.editLocked/);
  });

  it.each(LANGUAGES)("points to Duplicate in the lock note (%s)", (language) => {
    const { detail, list } = DICTIONARIES[language].smartCapture;
    expect(detail.editLocked).toContain(list.duplicate);
  });
});

describe("deleting magnets (F4, F5)", () => {
  const list = (language: "id" | "en") => DICTIONARIES[language].smartCapture.list;

  it("says the leads are deleted too", () => {
    expect(deleteDescription(list("id"), ["Draft"], "id-ID")).toBe(
      "Yakin ingin menghapus 1 item? Tindakan ini tidak bisa dibatalkan. Semua calon klien dari magnet ini ikut terhapus.",
    );
    expect(deleteDescription(list("en"), ["Inactive", "Draft"], "en-US")).toBe(
      "Are you sure you want to delete 2 item(s)? This action cannot be undone. All leads of these magnets are deleted too.",
    );
  });

  it("warns that an active magnet's link stops working, counting only the active ones", () => {
    expect(deleteDescription(list("id"), ["Active", "Draft", "Active"], "id-ID")).toContain(
      "2 magnet masih aktif, jadi tautannya tidak bisa dibuka lagi.",
    );
    expect(deleteDescription(list("en"), ["Active"], "en-US")).toContain(
      "1 magnet is still active, so its link will stop working.",
    );
    expect(deleteDescription(list("en"), ["Inactive"], "en-US")).not.toContain("still active");
  });

  it("asks the same question in the list and on the detail page", () => {
    expect(LIST).toContain("description={deleteDescription(text, deleteTarget?.statuses ?? [], dateLocale(language))}");
    expect(DETAIL).toContain("description={deleteDescription(listText, [data.status], dateLocale(language))}");
  });

  it("deletes from the detail page with the list's endpoint, then opens the list", () => {
    expect(DETAIL).not.toContain("deleteSoon");
    expect(DETAIL).toMatch(/deleteMutate\(\[id\][\s\S]*?router\.push\("\/smart-capture"\)/);
  });
});

describe("why a lead's phone number is not valid (F9)", () => {
  // BE's table: the code, then the sentence in each language.
  const SENTENCES = {
    too_short: ["Nomor telepon terlalu pendek", "Phone number is too short"],
    too_long: ["Nomor telepon terlalu panjang", "Phone number is too long"],
    invalid_characters: ["Nomor telepon berisi huruf atau simbol", "Phone number contains letters or symbols"],
    invalid: ["Nomor telepon tidak valid", "Phone number is not valid"],
  } as const;

  it.each(LANGUAGES.map((language, i) => [language, i] as const))("writes BE's sentence for each code (%s)", (language, i) => {
    const text = DICTIONARIES[language].smartCapture.submissions.phoneErrors;
    expect(Object.keys(text)).toEqual(Object.keys(SENTENCES));
    for (const [code, sentences] of Object.entries(SENTENCES)) expect(phoneErrorText(text, code)).toBe(sentences[i]);
  });

  it("reads an unknown code as not valid, and nothing as no message", () => {
    const text = DICTIONARIES.id.smartCapture.submissions.phoneErrors;
    expect(phoneErrorText(text, "too_weird")).toBe("Nomor telepon tidak valid");
    expect(phoneErrorText(text, "constructor")).toBe("Nomor telepon tidak valid");
    expect(phoneErrorText(text, null)).toBe("");
    expect(phoneErrorText(text, undefined)).toBe("");
  });

  it("shows it with the email error in the Error Message column, still sorted by the email error", () => {
    expect(LEADS).toMatch(/accessorKey: 'error_message',[\s\S]*?phoneErrorText\(text\.phoneErrors, row\.original\.phone_error\),\s*row\.original\.error_message,/);
  });
});

describe("the detail page's hints (F1, F8)", () => {
  it.each([
    ["id", "Berapa kali formulir dibuka", "Calon klien yang emailnya berhasil terkirim"],
    ["en", "How many times the form was opened", "Leads whose email was sent successfully"],
  ] as const)("say what the numbers count (%s)", (language, views, validLeads) => {
    const { detail } = DICTIONARIES[language].smartCapture;
    expect(detail.viewsHint).toBe(views);
    expect(detail.validLeadsHint).toBe(validLeads);
  });
});

describe("the guide texts (F6, F7)", () => {
  it.each([
    ["id", "tampil di tabel", "email hadiahnya berhasil terkirim", "beserta semua calon kliennya"],
    ["en", "shown in the table", "reward email sent", "together with all its leads"],
  ] as const)("count all matching magnets, define valid as email sent, and warn about the leads (%s)", (language, pageOnly, valid, leads) => {
    const { stats, actions } = DICTIONARIES[language].tour.smartCapture;
    expect(stats.body).not.toContain(pageOnly);
    expect(stats.body).toContain(valid);
    expect(actions.body).toContain(leads);
  });
});

describe("the tab of drafts and inactive magnets (BE suggestion)", () => {
  it.each([
    ["id", "Draf & Nonaktif"],
    ["en", "Draft & Inactive"],
  ] as const)("is named after both, so drafts are easy to find (%s)", (language, label) => {
    const { smartCapture, tour } = DICTIONARIES[language];
    expect(smartCapture.list.tabs.inactive).toBe(label);
    expect(tour.smartCapture.tabs.title).toContain(label);
    expect(tour.smartCapture.tabs.body).toContain(label);
    expect(tour.smartCapture.empty.body).toContain(label);
  });

  it("still holds Draft and Inactive", () => {
    expect(read("components/smart-capture/SmartCaptureClient.tsx")).toContain("status: ['Draft', 'Inactive']");
  });
});
