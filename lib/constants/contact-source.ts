// lib/constants/contact-source.ts
//
// Single source of truth for a contact's `source` (API v1.158.0, BE-1.1): the
// table column, the toolbar filter and the detail page all read from here.
//
// `source` is the LATEST channel that brought the contact in, not its first
// origin: from IMP-9 a web-widget chat matched to an existing contact by email
// sets it to `web_widget` and stamps `source_updated_at`.

import { en, type Dictionary } from "@/lib/constants/i18n/en";

/** The labels in one language: t.contacts.sources. */
export type ContactSourceText = Dictionary["contacts"]["sources"];

// Every `source` the API sends, in its order. The label of each, per language,
// is in t.contacts.sources.
export const CONTACT_SOURCES = [
  "manual",
  "omnichannel",
  "import",
  "whatsapp",
  "sms",
  "email",
  "messenger",
  "instagram",
  "web_widget",
  "smart_capture",
  "email_marketing",
  "wa_marketing",
  "crm_company",
  "ticket",
] as const;

export type ContactSource = (typeof CONTACT_SOURCES)[number];

// Filter value the API reads as "contact without a source".
export const UNKNOWN_CONTACT_SOURCE = "unknown";

/** Filter options in API order, Unknown last, in the given language. */
export function contactSourceOptions(
  text: ContactSourceText = en.contacts.sources,
): { value: string; label: string }[] {
  return [
    ...CONTACT_SOURCES.map((value) => ({
      value,
      label: text[value],
    })),
    { value: UNKNOWN_CONTACT_SOURCE, label: text.unknown },
  ];
}

/**
 * Label for a contact's source; null (older contacts) reads "Unknown". A
 * source this list does not know yet is shown as the API sent it.
 */
export function contactSourceLabel(
  source?: string | null,
  text: ContactSourceText = en.contacts.sources,
): string {
  if (!source) return text.unknown;
  return (CONTACT_SOURCES as readonly string[]).includes(source) ? text[source as ContactSource] : source;
}

/**
 * The `source` query value: comma-joined, OR-ed by the API. SuperTable hands a
 * multiselect over as an array, but its URL sync gives ONE picked value back
 * as a plain string, so both shapes are read. Undefined when nothing is picked.
 */
export function contactSourceQuery(raw: unknown): string | undefined {
  const values = Array.isArray(raw) ? raw : typeof raw === "string" ? [raw] : [];
  const picked = values.filter((v): v is string => typeof v === "string" && v.length > 0);
  return picked.length > 0 ? picked.join(",") : undefined;
}
