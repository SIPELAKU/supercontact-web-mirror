// lib/constants/i18n/settings.ts
//
// One language choice for the public site and the logged-in app, kept in the
// browser (no backend). Until someone picks a language, both are Indonesian.
// While the app's switch is hidden (HIDDEN_FEATURES.languageSwitch) the app
// stays English, its current text, because it is still being translated.
//
// Apart from the dictionaries (./index) on purpose: LanguageProvider wraps the
// public pages too, and they must not download the app's texts.

export type Language = "en" | "id";

/** Each language named in itself, as language pickers usually do. */
export const LANGUAGE_OPTIONS: { value: Language; label: string; short: string }[] = [
  { value: "en", label: "English", short: "EN" },
  { value: "id", label: "Bahasa Indonesia", short: "ID" },
];

/** The app for someone who has not picked a language (once the switch shows). */
export const DEFAULT_APP_LANGUAGE: Language = "id";
/** The app while its switch is hidden: the English it shows today. */
export const APP_LANGUAGE_WHILE_HIDDEN: Language = "en";
export const DEFAULT_SITE_LANGUAGE: Language = "id";

export const LANGUAGE_STORAGE_KEY = "smartsales.language";
