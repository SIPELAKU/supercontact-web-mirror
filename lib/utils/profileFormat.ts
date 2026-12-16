// lib/utils/profileFormat.ts
//
// Shared by My Profile and the Key People profile page.

/** "February 2026" in the given locale; "-" when the date is missing or
 *  unreadable. */
export function formatJoinedDate(value: string | null | undefined, locale: string): string {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString(locale, { month: "long", year: "numeric" });
}

/** The clock where someone is, e.g. "14:05"; null for an unknown time zone. */
export function localTime(timezone: string | null | undefined, now: Date = new Date()): string | null {
  const zone = (timezone ?? "").trim();
  if (!zone) return null;
  try {
    return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: zone }).format(now);
  } catch {
    return null;
  }
}
