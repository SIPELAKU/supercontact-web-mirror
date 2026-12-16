// lib/utils/language.ts
//
// The language choice shared by the public site and the app: reading and
// saving it, and turning it into the language each side shows.

import type { Dictionary } from "@/lib/constants/i18n";
import {
  APP_LANGUAGE_WHILE_HIDDEN,
  DEFAULT_APP_LANGUAGE,
  DEFAULT_SITE_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  type Language,
} from "@/lib/constants/i18n/settings";

type KeyValueStore = Pick<Storage, "getItem" | "setItem">;

export function parseLanguage(value: unknown): Language | null {
  return value === "en" || value === "id" ? value : null;
}

/** The saved choice; null when none, unreadable, or storage is blocked. */
export function readStoredLanguage(store: KeyValueStore | null | undefined): Language | null {
  try {
    return parseLanguage(store?.getItem(LANGUAGE_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Saves the choice; a blocked storage (private window) is ignored. */
export function writeStoredLanguage(store: KeyValueStore | null | undefined, language: Language): void {
  try {
    store?.setItem(LANGUAGE_STORAGE_KEY, language);
  } catch {
    // The choice then lasts until the page is reloaded.
  }
}

/** The public site: the choice, or Indonesian. */
export function siteLanguage(choice: Language | null): Language {
  return choice ?? DEFAULT_SITE_LANGUAGE;
}

/** The app: English while the switch is hidden, else the choice or Indonesian. */
export function appLanguage(choice: Language | null, switchHidden: boolean): Language {
  if (switchHidden) return APP_LANGUAGE_WHILE_HIDDEN;
  return choice ?? DEFAULT_APP_LANGUAGE;
}

// Every text of the dictionary as a dotted path: "topbar.notifications",
// "profileMenu.logout", ... Menu names are left out: they go through navLabel().
type TextPaths<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends string
    ? `${Prefix}${K}`
    : T[K] extends Record<string, unknown>
      ? TextPaths<T[K], `${Prefix}${K}.`>
      : never;
}[keyof T & string];

/** A key for <T k="..." />; a typo is a TypeScript error, not a blank on screen. */
export type TextKey = TextPaths<Omit<Dictionary, "navLabels">>;

/** The text under a dotted key, e.g. lookup(en, "topbar.notifications").
 *  Falls back to the key itself, which TextKey should make impossible. */
export function lookup(dictionary: Dictionary, key: TextKey): string {
  let node: unknown = dictionary;
  for (const part of key.split(".")) {
    node = node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined;
  }
  return typeof node === "string" ? node : key;
}

/** "Notifications, {count} unread" + { count: 3 } -> "Notifications, 3 unread".
 *  An unknown placeholder is left as it is. */
export function formatText(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match,
  );
}

/** A count in its singular or plural sentence: { one: "{count} row", other:
 *  "{count} rows" } + 2 -> "2 rows". `locale` groups the digits (2,000 / 2.000). */
export function pluralText(
  forms: { one: string; other: string },
  count: number,
  locale?: string,
  values: Record<string, string | number> = {},
): string {
  return formatText(count === 1 ? forms.one : forms.other, { ...values, count: count.toLocaleString(locale) });
}

/** The locale dates are written in for a language: "7 Desember 2026" in
 *  Indonesian, "December 7, 2026" in English. Amounts and Rupiah keep id-ID. */
export function dateLocale(language: Language): string {
  return language === "id" ? "id-ID" : "en-US";
}

/** A Sidebar or Settings menu name in the dictionary's language; the English
 *  name itself when there is no entry. */
export function navLabel(dictionary: Dictionary, name: string): string {
  return Object.prototype.hasOwnProperty.call(dictionary.navLabels, name) ? dictionary.navLabels[name] : name;
}

/** The label of an API value ("In Progress" -> "Dikerjakan") from a
 *  dictionary map keyed by the values; the value itself when the map has no
 *  entry, so a value the API adds later still shows. */
export function valueLabel(labels: Record<string, string>, value: string | null | undefined): string {
  if (!value) return "";
  return Object.prototype.hasOwnProperty.call(labels, value) ? labels[value] : value;
}
