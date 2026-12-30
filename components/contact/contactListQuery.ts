// components/contact/contactListQuery.ts

import type { Contact } from "@/lib/models/types";

/**
 * The server-backed contact filters: the three Phase 3 added (spec A0.1 / E8)
 * plus `source` (BE-1.1). `tag_ids` is a LIST because the filter is an AND
 * across ids; `source` is one comma-joined string the API ORs.
 */
export interface ContactFilters {
    customer_type_id?: string;
    region_id?: string;
    tag_ids?: string[];
    source?: string;
}

/**
 * The list's query without paging: search, sort and filters as the table has
 * them. The export sends the same, so "all rows" are the rows that match.
 */
export function contactListQuery(query: {
    search?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    filters?: ContactFilters;
}): URLSearchParams {
    const { search, sortBy, sortOrder, filters } = query;
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (sortBy) {
        params.set("sort_by", sortBy);
        params.set("sort_order", sortOrder ?? "asc");
    }
    // `tag_ids` is REPEATED, not comma-joined: the filter is an AND
    // across ids (spec A0.1), and `append` is what the API's
    // `List[UUID]` query parameter reads.
    if (filters?.customer_type_id) params.set("customer_type_id", filters.customer_type_id);
    if (filters?.region_id) params.set("region_id", filters.region_id);
    for (const tagId of filters?.tag_ids ?? []) params.append("tag_ids", tagId);
    if (filters?.source) params.set("source", filters.source);
    return params;
}

export interface ContactPage {
    contacts: Contact[];
    /** `null` when the request asked the API to skip the count. */
    total: number | null;
}

/**
 * One page of the contact list. A refused request (HTTP error, or a body with
 * `success: false`, or no JSON at all) is THROWN with the API's message, or ""
 * when it gave none. Read as a page it had no `data`, so a server error used
 * to show as "no contacts yet".
 */
export async function fetchContactPage(
    token: string,
    params: URLSearchParams,
): Promise<ContactPage> {
    const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/contacts?${params.toString()}`,
        {
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
        },
    );
    const json = await res.json().catch(() => null);
    if (!res.ok || !json || json.success === false) {
        throw new Error(json?.error?.message || json?.message || "");
    }
    const contacts: Contact[] = Array.isArray(json.data)
        ? json.data
        : Array.isArray(json.data?.contacts)
            ? json.data.contacts
            : [];
    const total = json.data?.total ?? json.total;
    return { contacts, total: typeof total === "number" ? total : null };
}
