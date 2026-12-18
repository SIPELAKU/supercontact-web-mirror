// lib/utils/assistantForm.ts
//
// The assistant's edit form as data: what is typed, what changed, whether it
// can be sent, and what a refusal means. Nothing here knows what a contact is:
// the boxes come from the server (`fields`), their first values from the
// record. Tested in assistantForm.test.ts, also with a made-up deal form.

import type {
  AssistantEditForm,
  AssistantFormField,
  AssistantFormRecord,
  AssistantFormStatus,
} from "@/lib/api/assistant";

/** What the boxes hold, by field key. */
export type FormValues = Record<string, string>;

export interface EditFormState {
  form: AssistantEditForm;
  // On this device's clock.
  expiresAt: number;
  // The record being edited and what its boxes hold now. Kept with the chat,
  // not in the form on screen, so closing the panel loses nothing.
  recordId: string;
  values: FormValues;
  // A newer message, card or form took over.
  replaced?: boolean;
  // Cannot be sent any more: the server does not know the form (404), or the
  // record went away (422 on `record_id`).
  gone?: boolean;
  // What is on its way to the server.
  busy?: "submit" | "cancel" | null;
  // From the server, under each box: "Format email belum benar".
  errors?: Record<string, string>;
  // Above the buttons: nothing was changed, or the request failed.
  notice?: "noChanges" | "failed" | null;
  // After Lanjut, what the user said: "Ubah kontak afif: Nomor HP, Perusahaan".
  sentText?: string | null;
}

/** The boxes as the record has them now; empty where it has nothing. */
export function recordValues(fields: AssistantFormField[], record: AssistantFormRecord | undefined): FormValues {
  return Object.fromEntries(fields.map((field) => [field.key, record?.values[field.key] ?? ""]));
}

/** A form that just came in: the first record, as it is. */
export function newEditForm(form: AssistantEditForm, expiresAt: number): EditFormState {
  const record = form.records[0];
  return { form, expiresAt, recordId: record?.id ?? "", values: recordValues(form.fields, record) };
}

export function currentRecord(state: EditFormState): AssistantFormRecord | undefined {
  return state.form.records.find((record) => record.id === state.recordId);
}

export type BoxChange = "same" | "changed" | "cleared";

/** How a box differs from what the record has. Spaces at either end do not count. */
export function boxChange(before: string | null | undefined, typed: string | undefined): BoxChange {
  const was = (before ?? "").trim();
  const now = (typed ?? "").trim();
  if (was === now) return "same";
  return now === "" ? "cleared" : "changed";
}

/** The boxes that differ from the record, in the form's order. */
export function changedKeys(state: EditFormState): string[] {
  const record = currentRecord(state);
  return state.form.fields
    .filter((field) => boxChange(record?.values[field.key], state.values[field.key]) !== "same")
    .map((field) => field.key);
}

/** Required boxes left empty. */
export function missingRequired(state: EditFormState): string[] {
  return state.form.fields
    .filter((field) => field.required && !(state.values[field.key] ?? "").trim())
    .map((field) => field.key);
}

/** Lanjut: something changed, and nothing required is empty. */
export function canSend(state: EditFormState): boolean {
  return !!currentRecord(state) && changedKeys(state).length > 0 && missingRequired(state).length === 0;
}

/** Every box, as typed: the server decides what changed. Empty clears it. */
export function formPayload(state: EditFormState): FormValues {
  return Object.fromEntries(state.form.fields.map((field) => [field.key, state.values[field.key] ?? ""]));
}

/** Another record picked: its boxes as it has them, what was typed is gone. */
export function pickRecord(state: EditFormState, recordId: string): EditFormState {
  const record = state.form.records.find((item) => item.id === recordId);
  if (!record || recordId === state.recordId) return state;
  return { ...state, recordId, values: recordValues(state.form.fields, record), errors: {}, notice: null };
}

/** A box typed in: its error and the note above the buttons are out of date. */
export function typeValue(state: EditFormState, key: string, value: string): EditFormState {
  const errors = { ...state.errors };
  delete errors[key];
  return { ...state, values: { ...state.values, [key]: value }, errors, notice: null };
}

export type EditFormStatus = "open" | AssistantFormStatus | "replaced" | "gone";

export function editFormStatus(state: EditFormState, now: number): Exclude<EditFormStatus, "pending"> {
  if (state.replaced) return "replaced";
  if (state.gone) return "gone";
  const { status } = state.form;
  if (status !== "pending") return status;
  return now >= state.expiresAt ? "expired" : "open";
}

const FINISHED: AssistantFormStatus[] = ["done", "cancelled", "expired"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * The form after the server refused a send or a cancel. `status` is the HTTP
 * status (null: no answer came), `details` the error's details:
 * - 422 `fields`: a message under each box, the form stays open;
 * - 422 `no_changes`: a note above the buttons;
 * - 422 `record_id`, 404: the form cannot be sent any more;
 * - 409: it was sent, cancelled or ran out already;
 * - anything else: "try again" above the buttons.
 */
export function formRefusal(state: EditFormState, status: number | null, details: unknown): EditFormState {
  const base: EditFormState = { ...state, busy: null };
  const info = isRecord(details) ? details : {};
  if (status === 404) return { ...base, gone: true };
  if (status === 409 && FINISHED.includes(info.status as AssistantFormStatus)) {
    return { ...base, form: { ...state.form, status: info.status as AssistantFormStatus } };
  }
  if (status === 422) {
    if (info.field === "record_id") return { ...base, gone: true };
    if (info.error === "no_changes") return { ...base, notice: "noChanges" };
    if (isRecord(info.fields)) {
      const shown = new Set(state.form.fields.map((field) => field.key));
      const errors = Object.fromEntries(
        Object.entries(info.fields).filter(
          (entry): entry is [string, string] => shown.has(entry[0]) && typeof entry[1] === "string",
        ),
      );
      // Only boxes this form does not show: nothing to point at.
      if (Object.keys(errors).length > 0) return { ...base, errors, notice: null };
    }
  }
  return { ...base, notice: "failed" };
}

/** The first box with an error, in the form's order. */
export function firstError(state: EditFormState): string | null {
  return state.form.fields.find((field) => state.errors?.[field.key])?.key ?? null;
}
