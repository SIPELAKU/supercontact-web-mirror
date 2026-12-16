// lib/utils/shortDistance.ts
//
// How long ago, short enough for a narrow list row: "now", "5 m", "3 h",
// "2 d", "1 month" in English; "baru saja", "5 menit", "3 jam" in Indonesian.

import { formatDistanceToNow } from "date-fns";
import type { Language } from "@/lib/constants/i18n";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";

export function shortDistance(date: Date, language: Language): string {
  const distance = formatDistanceToNow(date, { addSuffix: false, locale: dateFnsLocale(language) });
  if (language === "id") {
    return distance.replace("kurang dari 1 menit", "baru saja").replace("sekitar ", "");
  }
  return distance
    .replace("less than a minute", "now")
    .replace("about ", "")
    .replace(/minutes?/, "m")
    .replace(/hours?/, "h")
    .replace(/days?/, "d");
}
