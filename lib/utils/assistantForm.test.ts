import { describe, expect, it } from "vitest";
import type { AssistantEditForm } from "@/lib/api/assistant";
import {
  boxChange,
  canSend,
  changedKeys,
  editFormStatus,
  firstError,
  formPayload,
  formRefusal,
  missingRequired,
  newEditForm,
  pickRecord,
  recordValues,
  typeValue,
  type EditFormState,
} from "./assistantForm";

const NOW = Date.parse("2026-12-18T03:00:00Z");
const LATER = NOW + 10 * 60 * 1000;

// Not a contact on purpose: the form must work for any kind of record.
const dealForm = (over: Partial<AssistantEditForm> = {}): AssistantEditForm => ({
  id: "f-deal",
  entity: "deal",
  status: "pending",
  title: "Ubah deal",
  records: [
    {
      id: "d1",
      label: "Server baru",
      description: "PT Maju",
      url: "/deal/d1",
      values: { title: "Server baru", amount: "5000000", note: null },
    },
    {
      id: "d2",
      label: "Lisensi",
      description: "CV Jaya",
      url: null,
      values: { title: "Lisensi", amount: null, note: "lama" },
    },
  ],
  fields: [
    { key: "title", label: "Judul", required: true, max_length: 100, input: "text" },
    { key: "amount", label: "Nilai", required: false, max_length: 20, input: "text" },
    { key: "note", label: "Catatan", required: false, max_length: 500, input: "textarea" },
  ],
  expires_at: "2026-12-18T03:10:00Z",
  ...over,
});

const contactForm = (): AssistantEditForm => ({
  id: "f-contact",
  entity: "contact",
  status: "pending",
  title: "Ubah kontak",
  records: [
    {
      id: "c1",
      label: "afif",
      description: "afif@ex.com",
      url: "/contact/detail/c1",
      values: { name: "afif", email: "afif@ex.com", phone_number: "0891111111", company: null },
    },
  ],
  fields: [
    { key: "name", label: "Nama", required: true, max_length: 255, input: "text" },
    { key: "email", label: "Email", required: false, max_length: 255, input: "email" },
    { key: "phone_number", label: "Nomor HP", required: false, max_length: 30, input: "tel" },
    { key: "company", label: "Perusahaan", required: false, max_length: 255, input: "text" },
  ],
  expires_at: "2026-12-18T03:10:00Z",
});

const typed = (state: EditFormState, values: Record<string, string>) =>
  Object.entries(values).reduce((next, [key, value]) => typeValue(next, key, value), state);

describe("a new form", () => {
  it("starts on the first record, empty boxes where it has nothing", () => {
    const state = newEditForm(dealForm(), LATER);
    expect(state.recordId).toBe("d1");
    expect(state.values).toEqual({ title: "Server baru", amount: "5000000", note: "" });
    expect(state.expiresAt).toBe(LATER);
  });

  it("has a box for every field, also one the record does not mention", () => {
    expect(recordValues(dealForm().fields, { id: "x", label: "x", description: null, url: null, values: {} })).toEqual({
      title: "",
      amount: "",
      note: "",
    });
  });
});

describe("what changed", () => {
  it("does not count spaces at either end", () => {
    expect(boxChange("PT Maju", "  PT Maju ")).toBe("same");
    expect(boxChange(null, "   ")).toBe("same");
    expect(boxChange(null, "")).toBe("same");
  });

  it("tells a new value from an emptied box", () => {
    expect(boxChange("0891111111", "081299998888")).toBe("changed");
    expect(boxChange(null, "PT Maju")).toBe("changed");
    expect(boxChange("PT Maju", "")).toBe("cleared");
    expect(boxChange("PT Maju", "  ")).toBe("cleared");
  });

  it("lists the changed boxes in the form's order", () => {
    const state = typed(newEditForm(contactForm(), LATER), { company: "PT Maju", phone_number: "081299998888" });
    expect(changedKeys(state)).toEqual(["phone_number", "company"]);
  });

  it("compares with the record that is picked", () => {
    const state = pickRecord(newEditForm(dealForm(), LATER), "d2");
    expect(changedKeys(state)).toEqual([]);
    expect(changedKeys(typeValue(state, "note", ""))).toEqual(["note"]);
  });
});

describe("Lanjut", () => {
  const fresh = () => newEditForm(dealForm(), LATER);

  it("is off while nothing changed", () => {
    expect(canSend(fresh())).toBe(false);
    expect(canSend(typeValue(fresh(), "title", " Server baru  "))).toBe(false);
  });

  it("is on once something changed", () => {
    expect(canSend(typeValue(fresh(), "amount", "7500000"))).toBe(true);
    // Emptying a box is a change too.
    expect(canSend(typeValue(fresh(), "amount", ""))).toBe(true);
  });

  it("is off while a required box is empty", () => {
    const state = typed(fresh(), { amount: "7500000", title: "  " });
    expect(missingRequired(state)).toEqual(["title"]);
    expect(canSend(state)).toBe(false);
  });

  it("is off when the picked record is not in the form", () => {
    expect(canSend({ ...typeValue(fresh(), "amount", "1"), recordId: "nope" })).toBe(false);
  });
});

describe("what is sent", () => {
  it("is every box as typed, the empty ones too", () => {
    const state = typed(newEditForm(contactForm(), LATER), { company: " PT Maju ", email: "" });
    expect(formPayload(state)).toEqual({ name: "afif", email: "", phone_number: "0891111111", company: " PT Maju " });
  });
});

describe("picking another record", () => {
  it("fills every box again with that record", () => {
    const state = pickRecord(typeValue(newEditForm(dealForm(), LATER), "title", "Server lama"), "d2");
    expect(state.recordId).toBe("d2");
    expect(state.values).toEqual({ title: "Lisensi", amount: "", note: "lama" });
  });

  it("drops the messages of the other record", () => {
    const refused = formRefusal(newEditForm(dealForm(), LATER), 422, { fields: { title: "Wajib diisi" } });
    expect(pickRecord(refused, "d2").errors).toEqual({});
  });

  it("ignores a record the form does not have, or the same one", () => {
    const state = typeValue(newEditForm(dealForm(), LATER), "title", "X");
    expect(pickRecord(state, "zzz")).toBe(state);
    expect(pickRecord(state, "d1")).toBe(state);
  });
});

describe("typing", () => {
  it("clears the message under that box only, and the note above the buttons", () => {
    const refused = formRefusal(newEditForm(dealForm(), LATER), 422, {
      fields: { title: "Minimal 3 huruf", amount: "Isinya belum benar" },
    });
    const next = typeValue({ ...refused, notice: "failed" }, "amount", "9");
    expect(next.errors).toEqual({ title: "Minimal 3 huruf" });
    expect(next.notice).toBeNull();
  });
});

describe("status", () => {
  const state = newEditForm(dealForm(), LATER);

  it("is open until it runs out", () => {
    expect(editFormStatus(state, NOW)).toBe("open");
    expect(editFormStatus(state, LATER)).toBe("expired");
  });

  it("follows the server, and what happened on this device first", () => {
    expect(editFormStatus({ ...state, form: { ...state.form, status: "done" } }, LATER)).toBe("done");
    expect(editFormStatus({ ...state, form: { ...state.form, status: "cancelled" } }, NOW)).toBe("cancelled");
    expect(editFormStatus({ ...state, replaced: true }, NOW)).toBe("replaced");
    expect(editFormStatus({ ...state, gone: true }, NOW)).toBe("gone");
  });
});

describe("a refused send", () => {
  const sending: EditFormState = { ...typeValue(newEditForm(contactForm(), LATER), "email", "afif@"), busy: "submit" };

  it("puts each message under its box, and the form stays open", () => {
    const next = formRefusal(sending, 422, {
      fields: { email: "Format email belum benar", phone_number: "Sudah dipakai kontak Budi" },
    });
    expect(next.errors).toEqual({ email: "Format email belum benar", phone_number: "Sudah dipakai kontak Budi" });
    expect(next.busy).toBeNull();
    expect(editFormStatus(next, NOW)).toBe("open");
    // The keyboard goes to the first one in the form's order.
    expect(firstError(next)).toBe("email");
  });

  it("says so above the buttons when a message is for a box the form does not show", () => {
    const next = formRefusal(sending, 422, { fields: { tags: "Isinya belum benar" } });
    expect(next.notice).toBe("failed");
    expect(next.errors).toEqual({});
  });

  it("nothing changed: a note above the buttons", () => {
    expect(formRefusal(sending, 422, { error: "no_changes" }).notice).toBe("noChanges");
  });

  it("the record is gone: the form cannot be sent any more", () => {
    expect(editFormStatus(formRefusal(sending, 422, { field: "record_id" }), NOW)).toBe("gone");
    expect(editFormStatus(formRefusal(sending, 404, null), NOW)).toBe("gone");
  });

  it("already sent, cancelled or run out: shows that", () => {
    for (const status of ["done", "cancelled", "expired"] as const) {
      expect(editFormStatus(formRefusal(sending, 409, { status }), NOW)).toBe(status);
    }
  });

  it("anything else: try again, with what was typed", () => {
    for (const [status, details] of [
      [403, null],
      [500, null],
      [null, null],
      [409, { status: "weird" }],
      [422, "text"],
    ] as const) {
      const next = formRefusal(sending, status, details);
      expect(next).toMatchObject({ notice: "failed", busy: null, values: sending.values });
    }
  });
});
