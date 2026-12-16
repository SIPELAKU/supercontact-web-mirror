import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { Dictionary } from "@/lib/constants/i18n"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getCleanPath(pathname: string) {
  const cleanPath = pathname.replace(/^\/+/, "")
  return cleanPath.charAt(0).toUpperCase() + cleanPath.slice(1)
}

export function parseNoteDate(date: string, time: string): Date {
  return new Date(`${date}T${time}`);
}


export function GetRelativeTime(
  date: string,
  time: string,
  text: Dictionary["notes"]["reminderTime"],
): string {
  const target = parseNoteDate(date, time);
  const now = new Date();

  const diffMs = target.getTime() - now.getTime();
  const diffHoursTotal = Math.round(diffMs / (1000 * 60 * 60));

  const isFuture = diffHoursTotal > 0;
  const absHours = Math.abs(diffHoursTotal);

  const days = Math.floor(absHours / 24);
  const hours = absHours % 24;

  const withCount = (one: string, other: string, count: number) =>
    (count === 1 ? one : other).replace("{count}", String(count));

  if (days === 0) {
    return isFuture
      ? withCount(text.inHour, text.inHours, hours)
      : withCount(text.hourAgo, text.hoursAgo, hours);
  }

  return isFuture
    ? withCount(text.inDay, text.inDays, days)
    : withCount(text.dayAgo, text.daysAgo, days);
}

