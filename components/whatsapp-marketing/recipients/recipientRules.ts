// Rules of the Recipients page that must match the API (BE answers of
// 23 Dec 2026, doc\bug fixing\TASK_2026_12_22_BE_wa_recipients_bugs.md).
// Pure functions, so the tests can check them without the page.
import type { Dictionary } from "@/lib/constants/i18n";
import type { UpdateWaRecipientData } from "@/lib/types/whatsapp-marketing";
import { pluralText } from "@/lib/utils/language";

/** The six fields of the Add/Edit form, as the API names them. */
export const RECIPIENT_FIELDS = ["name", "email", "phone_number", "position", "company", "address"] as const;
export type RecipientField = (typeof RECIPIENT_FIELDS)[number];
export type RecipientFormValues = Record<RecipientField, string>;

export type RecipientErrorKey = keyof Dictionary["waRecipients"]["form"]["errors"];

/**
 * The API's rules for a recipient typed in by hand, on add and on edit:
 * Name required (at least 3 letters), Phone Number required, Company at least
 * 3 and Address at least 6 when filled. Email and Position may stay empty;
 * Position has no minimum. The API checks the email format and whether the
 * number is valid, and its message is shown under the field (`serverFieldErrors`).
 */
export function validateRecipientForm(form: RecipientFormValues): Partial<Record<RecipientField, RecipientErrorKey>> {
  const errors: Partial<Record<RecipientField, RecipientErrorKey>> = {};
  const name = form.name.trim();
  const phone = form.phone_number.trim();
  const company = form.company.trim();
  const address = form.address.trim();

  if (!name) errors.name = "nameRequired";
  else if (name.length < 3) errors.name = "min3";

  if (!phone) errors.phone_number = "phoneRequired";
  else if (/[a-zA-Z]/.test(phone)) errors.phone_number = "noLetters";

  if (company && company.length < 3) errors.company = "min3";
  if (address && address.length < 6) errors.address = "min6";
  return errors;
}

/** A new recipient: the empty optional fields are left out. */
export function newRecipientFields(form: RecipientFormValues): Partial<RecipientFormValues> {
  const fields: Partial<RecipientFormValues> = {};
  for (const field of RECIPIENT_FIELDS) {
    const value = form[field].trim();
    if (value) fields[field] = value;
  }
  return fields;
}

/**
 * An edit: every field is sent. An emptied optional field goes as `null`, which
 * is how the API clears it (a field left out keeps its old value). Name and
 * Phone Number always go with it, as the API refuses a body of only nulls.
 */
export function recipientUpdatePayload(form: RecipientFormValues): UpdateWaRecipientData {
  const orNull = (value: string) => value.trim() || null;
  return {
    name: form.name.trim(),
    phone_number: form.phone_number.trim(),
    email: orNull(form.email),
    position: orNull(form.position),
    company: orNull(form.company),
    address: orNull(form.address),
  };
}

/**
 * The API's 422 messages per form field (`error.details: [{field, message}]`,
 * the field being the last part of the path, so `new_contact.phone_number`
 * comes as `phone_number`). The messages are the API's own words and are shown
 * as they are; details for other fields are left to the toast.
 */
export function serverFieldErrors(error: unknown): Partial<Record<RecipientField, string>> {
  const details = (error as { data?: { error?: { details?: unknown } } } | null)?.data?.error?.details;
  const out: Partial<Record<RecipientField, string>> = {};
  if (!Array.isArray(details)) return out;
  for (const item of details) {
    const field = item?.field;
    const message = item?.message;
    if (typeof message !== "string" || !message) continue;
    if (!(RECIPIENT_FIELDS as readonly unknown[]).includes(field)) continue;
    const key = field as RecipientField;
    out[key] = out[key] ? `${out[key]}; ${message}` : message;
  }
  return out;
}

export type ContactBlock = "noNameAndPhone" | "noName" | "noPhone";

/**
 * Why a contact cannot be imported as a recipient, or null when it can. The
 * API refuses the whole import when one picked contact has no name or no
 * phone number, so such contacts cannot be picked.
 */
export function contactBlock(contact: { name?: string | null; phone_number?: string | null }): ContactBlock | null {
  const hasName = !!contact.name?.trim();
  const hasPhone = !!contact.phone_number?.trim();
  if (!hasName && !hasPhone) return "noNameAndPhone";
  if (!hasName) return "noName";
  if (!hasPhone) return "noPhone";
  return null;
}

/** The counts DELETE /recipients and DELETE /recipients/all return. */
export interface DeleteCounts {
  deleted_recipients?: number;
  skipped_recipients?: number;
}

type ListToasts = Dictionary["waRecipients"]["toasts"];

/**
 * The toast after a delete, from the API's counts. A skipped recipient is one
 * still linked to a lead or deal. Without counts (an older API) the requested
 * number is used, as before.
 */
export function deleteToast(
  text: ListToasts,
  counts: DeleteCounts | null | undefined,
  requested: number,
  locale?: string
): { kind: "success" | "warning"; title: string; description?: string } {
  const deleted = typeof counts?.deleted_recipients === "number" ? counts.deleted_recipients : requested;
  const skipped = typeof counts?.skipped_recipients === "number" ? counts.skipped_recipients : 0;
  const title = deleted > 0 ? pluralText(text.deleted, deleted, locale) : text.noneDeleted;
  if (skipped > 0) return { kind: "warning", title, description: pluralText(text.skipped, skipped, locale) };
  return { kind: "success", title };
}
