// lib/api/page-tours.ts
//
// What the logged-in user did with the step-by-step guide of each page
// (/user-profile/page-tours). The server only remembers; when a guide opens is
// decided in lib/tours/rules.ts.

import { fetchWithTimeout } from "./api-client";
import { authHeaders, getFullUrl, handleResponse, jsonHeaders } from "./catalog-http";

export type PageTourEvent = "shown" | "completed" | "dismissed";

export interface PageTourStatus {
  // The page, e.g. "sales.products".
  tour_key: string;
  version: number;
  // seen: opened, but neither finished nor refused.
  status: "seen" | "completed" | "dismissed";
  shown_count: number;
  last_shown_at: string;
}

/** The guides the user has seen, for every page at once. */
export async function fetchPageTours(token: string): Promise<PageTourStatus[]> {
  const res = await fetchWithTimeout(getFullUrl("/user-profile/page-tours"), { headers: authHeaders(token) });
  const { data } = await handleResponse<{ tours?: PageTourStatus[] } | null>(res, "Failed to load page guides");
  // An empty list opens the guide, so a reply without one is an error.
  if (!Array.isArray(data?.tours)) throw new Error("Failed to load page guides");
  return data.tours;
}

/** Saves what happened; returns what the server has now. */
export async function sendPageTourEvent(
  token: string,
  tourKey: string,
  body: { event: PageTourEvent; version: number },
): Promise<PageTourStatus> {
  const res = await fetchWithTimeout(getFullUrl(`/user-profile/page-tours/${encodeURIComponent(tourKey)}/events`), {
    method: "POST",
    headers: jsonHeaders(token),
    body: JSON.stringify(body),
  });
  return (await handleResponse<PageTourStatus>(res, "Failed to save the page guide")).data;
}
