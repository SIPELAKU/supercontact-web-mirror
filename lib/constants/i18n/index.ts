// lib/constants/i18n/index.ts
//
// The app's texts in both languages, plus the language settings. A value
// imported from here brings both dictionaries into the page's download: code
// that public pages also use must import ./settings instead.

import { en, type Dictionary } from "./en";
import { id } from "./id";
import type { Language } from "./settings";

export * from "./settings";
export type { Dictionary };

export const DICTIONARIES: Record<Language, Dictionary> = { en, id };
