// lib/utils/dateFnsLocale.ts
//
// The date-fns locale for the app language: month and day names in the MUI
// calendar and in dates written with format(). Kept apart from language.ts so
// the public site does not load date-fns locales.

import { enUS, id } from "date-fns/locale";
import type { Locale } from "date-fns";
import type { Language } from "@/lib/constants/i18n";

export function dateFnsLocale(language: Language): Locale {
  return language === "id" ? id : enUS;
}
