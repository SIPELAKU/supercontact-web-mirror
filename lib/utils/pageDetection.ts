// lib/utils/pageDetection.ts
//
// Page detection: the web widget recognises which product/service page the
// visitor is on and introduces it from the Knowledge Base.
//
// The mode is set per widget (Settings > Web Widget). Only "off" and "url"
// exist for now; other modes are still being discussed. Markers are stored per
// MODE on the article (`page_markers: { url: [...] }`), so a mode added later
// gets its own list and switching modes never touches another mode's data.

import { en, type Dictionary } from "@/lib/constants/i18n/en";
import { formatText } from "@/lib/utils/language";

export const PAGE_DETECTION_MODES = ["off", "url"] as const;
export type PageDetectionMode = (typeof PAGE_DETECTION_MODES)[number];
/** A mode that reads a marker from the page (every mode except "off"). */
export type PageMarkerMode = Exclude<PageDetectionMode, "off">;

/** Markers on an article, grouped by mode. A mode the BE has no data for is absent. */
export type PageMarkers = Partial<Record<PageMarkerMode, string[]>>;

/** Stored value to a known mode. Absent (older backends) or unknown -> "off". */
export function toPageDetectionMode(value: unknown): PageDetectionMode {
  return (PAGE_DETECTION_MODES as readonly unknown[]).includes(value)
    ? (value as PageDetectionMode)
    : "off";
}

export const MAX_PAGE_URLS = 20;
export const MAX_PAGE_URL_LENGTH = 2048;

/**
 * Why a page URL can't be added, or null when it can. The URL is matched
 * EXACTLY by the BE (query, case and trailing slash included), so nothing is
 * tidied here beyond trimming the outer spaces.
 */
export function pageUrlError(
  value: string,
  current: readonly string[],
  /** The messages in the app language (knowledgeEditor.pageUrls.errors). */
  text: Dictionary["knowledgeEditor"]["pageUrls"]["errors"] = en.knowledgeEditor.pageUrls.errors,
): string | null {
  const url = value.trim();
  if (!url) return text.empty;
  if (!/^https?:\/\/\S+$/i.test(url)) return text.notFull;
  if (url.length > MAX_PAGE_URL_LENGTH) return formatText(text.tooLong, { max: MAX_PAGE_URL_LENGTH });
  if (current.includes(url)) return text.duplicate;
  if (current.length >= MAX_PAGE_URLS) return formatText(text.tooMany, { max: MAX_PAGE_URLS });
  return null;
}

/** The BE's 409 when a marker already belongs to another article. */
export interface PageMarkerConflict {
  mode: string;
  value: string;
  articleId: string;
  articleTitle: string;
}

export function pageMarkerConflict(err: unknown): PageMarkerConflict | null {
  const details = (err as { error?: { details?: unknown } } | null)?.error?.details as
    | Record<string, unknown>
    | null
    | undefined;
  if (!details || typeof details !== "object" || Array.isArray(details)) return null;
  if (details.reason !== "page_marker_taken") return null;
  return {
    mode: String(details.mode ?? ""),
    value: String(details.value ?? ""),
    articleId: String(details.article_id ?? ""),
    articleTitle: String(details.article_title || "another article"),
  };
}
