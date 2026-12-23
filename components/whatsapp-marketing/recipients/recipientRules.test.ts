import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { DICTIONARIES } from "@/lib/constants/i18n";
import { EXPORT_MAX_PAGES, EXPORT_PAGE_SIZE } from "@/lib/constants/export";
import { exportAllPages } from "@/lib/utils/exportAllPages";
import {
  RECIPIENT_FIELDS,
  contactBlock,
  deleteToast,
  newRecipientFields,
  recipientUpdatePayload,
  serverFieldErrors,
  validateRecipientForm,
  type RecipientFormValues,
} from "./recipientRules";

// The fixes agreed with BE on 23 Dec 2026 ("bug fixing/TASK_2026_12_22_BE_wa_recipients_bugs.md").
const read = (file: string) => readFileSync(file, "utf8");
const MODAL = read("components/whatsapp-marketing/recipients/AddRecipientModal.tsx");
const CLIENT = read("components/whatsapp-marketing/recipients/RecipientsClient.tsx");
const TABLE = read("components/whatsapp-marketing/recipients/RecipientsTable.tsx");
const LANGUAGES = ["id", "en"] as const;

const form = (values: Partial<RecipientFormValues> = {}): RecipientFormValues => ({
  name: "",
  email: "",
  phone_number: "",
  position: "",
  company: "",
  address: "",
  ...values,
});

describe("export of all rows (F1)", () => {
  const pages = (total: number) =>
    vi.fn(async (page: number, limit: number) => ({
      items: Array.from({ length: Math.max(0, Math.min(limit, total - (page - 1) * limit)) }, (_, i) => (page - 1) * limit + i),
      total,
    }));

  it("walks every page, EXPORT_PAGE_SIZE rows each, one after the other", async () => {
    const fetchPage = pages(1200);
    const progress: [number, number][] = [];
    const rows = await exportAllPages(fetchPage, (fetched, total) => progress.push([fetched, total]));
    expect(rows).toHaveLength(1200);
    expect(rows[1199]).toBe(1199);
    expect(EXPORT_PAGE_SIZE).toBe(500);
    expect(fetchPage.mock.calls).toEqual([[1, 500], [2, 500], [3, 500]]);
    expect(progress).toEqual([[500, 1200], [1000, 1200], [1200, 1200]]);
  });

  it("asks for the next page only after the previous one answered", async () => {
    let open = 0;
    let most = 0;
    await exportAllPages(async (page, limit) => {
      open++;
      most = Math.max(most, open);
      await new Promise((r) => setTimeout(r, 1));
      open--;
      return { items: Array.from({ length: page < 3 ? limit : 10 }, () => 0), total: 2 * limit + 10 };
    });
    expect(most).toBe(1);
  });

  it("stops at a short page and at EXPORT_MAX_PAGES", async () => {
    const shrinking = vi.fn(async () => ({ items: [1, 2, 3], total: 5000 }));
    expect(await exportAllPages(shrinking)).toEqual([1, 2, 3]);
    expect(shrinking).toHaveBeenCalledTimes(1);
    const endless = vi.fn(async (_page: number, limit: number) => ({ items: Array.from({ length: limit }, () => 0), total: 10_000_000 }));
    await exportAllPages(endless);
    expect(endless).toHaveBeenCalledTimes(EXPORT_MAX_PAGES);
  });

  it("is what the Recipients table gets for its export, with the current search and sort", () => {
    expect(CLIENT).toContain("onExportRequest={handleExportRequest}");
    expect(CLIENT).toMatch(/exportAllPages<WaRecipient>\(async \(exportPage, exportLimit\) => \{\s*const result = await fetchWaRecipients\(token, \{\s*recipient_type: 'whatsapp',\s*page: exportPage,\s*limit: exportLimit,\s*search: searchQuery \|\| undefined,\s*sort_by: sortBy,\s*sort_order: sortOrder,/);
    expect(TABLE).toContain("onExportRequest={onExportRequest}");
  });
});

describe("the Add/Edit rules (F2)", () => {
  it("needs a name and a phone number: an email alone is not enough", () => {
    expect(validateRecipientForm(form({ email: "ani@example.test" }))).toEqual({ name: "nameRequired", phone_number: "phoneRequired" });
    expect(validateRecipientForm(form({ name: "   ", phone_number: "  " }))).toEqual({ name: "nameRequired", phone_number: "phoneRequired" });
  });

  it("follows the API's minimums: name and company 3, address 6, position none", () => {
    expect(validateRecipientForm(form({ name: "Al", phone_number: "0812" }))).toEqual({ name: "min3" });
    expect(validateRecipientForm(form({ name: " Al ", phone_number: "0812" }))).toEqual({ name: "min3" });
    expect(validateRecipientForm(form({ name: "Budi", phone_number: "0812", position: "IT" }))).toEqual({});
    expect(validateRecipientForm(form({ name: "Budi", phone_number: "0812", company: "AB", address: "Jl 1" }))).toEqual({ company: "min3", address: "min6" });
    expect(validateRecipientForm(form({ name: "Budi", phone_number: "0812", company: "ABC", address: "Jl 123" }))).toEqual({});
  });

  it("refuses letters in the phone number", () => {
    expect(validateRecipientForm(form({ name: "Budi", phone_number: "08ab" }))).toEqual({ phone_number: "noLetters" });
    expect(validateRecipientForm(form({ name: "Budi", phone_number: "+44 20 7946 0958" }))).toEqual({});
  });

  it("marks Name and Phone Number as required in the window", () => {
    expect(MODAL).toMatch(/onChange=\{set\("name"\)\}\s*placeholder=\{text\.placeholders\.name\}\s*isRequired/);
    expect(MODAL).toMatch(/placeholder=\{text\.placeholders\.phone\}\s*isRequired/);
    expect(MODAL).toContain("Object.assign(errs, validateRecipientForm(form))");
  });

  it("puts the API's own 422 message under its field, word for word", () => {
    const error = Object.assign(new Error("Invalid request data"), {
      data: {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request data",
          details: [
            { field: "phone_number", message: "Invalid phone number for region: '0812'" },
            { field: "email", message: "Invalid email format: 'x'. Use a valid email address." },
            { field: "body", message: "Cannot process empty payload. Provide at least one field." },
          ],
        },
      },
    });
    expect(serverFieldErrors(error)).toEqual({
      phone_number: "Invalid phone number for region: '0812'",
      email: "Invalid email format: 'x'. Use a valid email address.",
    });
    expect(serverFieldErrors(new Error("x"))).toEqual({});
    expect(serverFieldErrors(null)).toEqual({});
    expect(MODAL).toContain("serverFieldErrors(err)");
  });

  it("sends a new recipient's filled fields only, trimmed", () => {
    expect(newRecipientFields(form({ name: " Budi ", phone_number: "0812", email: "" }))).toEqual({ name: "Budi", phone_number: "0812" });
    expect(MODAL).toContain("new_contact: newRecipientFields(form)");
  });

  it.each(LANGUAGES)("has a text for every rule and none for the old one (%s)", (language) => {
    const { errors } = DICTIONARIES[language].waRecipients.form;
    expect(Object.keys(errors)).toEqual(expect.arrayContaining(["nameRequired", "phoneRequired", "noLetters", "min3", "min6"]));
    expect(errors).not.toHaveProperty("identityRequired");
  });
});

describe("clearing a field on Edit (F3)", () => {
  it("sends an emptied optional field as null, always with name and phone number", () => {
    expect(recipientUpdatePayload(form({ name: "Budi", phone_number: "0812", email: "", position: " ", company: "PT Uji", address: "" }))).toEqual({
      name: "Budi",
      phone_number: "0812",
      email: null,
      position: null,
      company: "PT Uji",
      address: null,
    });
  });

  it("sends every field, so nothing keeps an old value by being left out", () => {
    expect(Object.keys(recipientUpdatePayload(form({ name: "Budi", phone_number: "0812" }))).sort()).toEqual([...RECIPIENT_FIELDS].sort());
    expect(MODAL).toContain("const updatePayload: UpdateWaRecipientData = recipientUpdatePayload(form);");
  });
});

describe("Import from Contacts (F4)", () => {
  it("blocks a contact without a name or a phone number, as the API refuses the whole import", () => {
    expect(contactBlock({ name: "Budi", phone_number: "0812" })).toBeNull();
    expect(contactBlock({ name: "Budi", phone_number: "" })).toBe("noPhone");
    expect(contactBlock({ name: "Budi", phone_number: null })).toBe("noPhone");
    expect(contactBlock({ name: "  ", phone_number: "0812" })).toBe("noName");
    expect(contactBlock({ name: null, phone_number: " " })).toBe("noNameAndPhone");
  });

  it("shows those contacts greyed out with the reason", () => {
    expect(MODAL).toContain("getOptionDisabled={(option) => contactBlock(option) !== null}");
    expect(MODAL).toContain("setSelectedContacts(newValue.filter((contact) => contactBlock(contact) === null))");
    expect(MODAL).toContain("text.contactBlocked[block]");
    expect(MODAL).toContain('helperText={errorText("contacts") ?? text.contactsHint}');
  });

  it.each(LANGUAGES)("has a reason for every block (%s)", (language) => {
    expect(Object.keys(DICTIONARIES[language].waRecipients.form.contactBlocked).sort()).toEqual(["noName", "noNameAndPhone", "noPhone"]);
  });

  it("says it in plain words", () => {
    expect(DICTIONARIES.id.waRecipients.form.contactBlocked).toEqual({
      noNameAndPhone: "Tidak punya nama dan nomor telepon",
      noName: "Tidak punya nama",
      noPhone: "Tidak punya nomor telepon",
    });
  });
});

describe("the toast after a delete (F5, F6)", () => {
  const id = DICTIONARIES.id.waRecipients.toasts;
  const en = DICTIONARIES.en.waRecipients.toasts;

  it("uses the API's counts", () => {
    expect(deleteToast(id, { deleted_recipients: 120, skipped_recipients: 0 }, 122)).toEqual({ kind: "success", title: "120 penerima berhasil dihapus." });
  });

  it("warns when some were skipped", () => {
    expect(deleteToast(id, { deleted_recipients: 118, skipped_recipients: 2 }, 120)).toEqual({
      kind: "warning",
      title: "118 penerima berhasil dihapus.",
      description: "2 tidak dihapus karena masih terhubung ke calon klien atau deal.",
    });
    expect(deleteToast(en, { deleted_recipients: 1, skipped_recipients: 1 }, 2)).toEqual({
      kind: "warning",
      title: "1 recipient deleted successfully.",
      description: "1 was not deleted because it is still linked to a lead or deal.",
    });
    expect(deleteToast(id, { deleted_recipients: 0, skipped_recipients: 3 }, 3)).toEqual({
      kind: "warning",
      title: "Tidak ada penerima yang dihapus.",
      description: "3 tidak dihapus karena masih terhubung ke calon klien atau deal.",
    });
  });

  it("falls back to the requested number when the API sends no counts", () => {
    expect(deleteToast(id, undefined, 3)).toEqual({ kind: "success", title: "3 penerima berhasil dihapus." });
    expect(deleteToast(id, {}, 1)).toEqual({ kind: "success", title: "1 penerima berhasil dihapus." });
  });

  it("is used for the checked ones and for Delete All", () => {
    expect(CLIENT).toContain("const result = await bulkDeleteMutation.mutateAsync(selectedToDelete);");
    expect(CLIENT).toContain("showDeleteToast(text.toasts, result?.data, selectedToDelete.length, locale);");
    expect(CLIENT).toContain("const result = await deleteAllMutation.mutateAsync();");
    expect(CLIENT).toContain("showDeleteToast(text.toasts, result?.data, result?.data?.total_recipients ?? 0, locale);");
    expect(CLIENT).not.toContain("deletedAll");
  });

  it.each(LANGUAGES)("has no old 'all deleted' text (%s)", (language) => {
    expect(DICTIONARIES[language].waRecipients.toasts).not.toHaveProperty("deletedAll");
  });
});
