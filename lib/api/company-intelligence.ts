// lib/api/company-intelligence.ts
import { fetchWithTimeout } from "./api-client";
import {
    CompanyIntelligenceSearchPayload,
    CompanyIntelligenceSearchResult,
    CompanyIntelligenceProfileResponse,
    CompanySocialInfo,
    SaveToCrmResponse,
    CompanyBulkImportPayload,
    CompanyBulkImportResponse,
    CompanyImportJobAction,
    CompanyImportJobCompaniesResponse,
    CompanyImportJobListResponse,
    CompanyImportJobResponse,
    SocialProfilesEnrichResponse,
    SocialLinksUpdatePayload,
    SocialLinksValues,
    SourcesStatusResponse,
} from "@/lib/types/company-intelligence";

export async function searchCompanyIntelligence(
    token: string,
    payload: CompanyIntelligenceSearchPayload,
    // storedOnly: only what is already stored, never a new outside search.
    options?: { storedOnly?: boolean }
): Promise<CompanyIntelligenceSearchResult> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    const query = options?.storedOnly ? "?db_only=true" : "";

    const res = await fetchWithTimeout(`${baseUrl}/company-intelligence/search${query}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
    });

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to search company intelligence";
        throw new Error(message);
    }

    return json?.data;
}

export async function getCompanyIntelligenceProfile(
    token: string,
    cacheId: string
): Promise<CompanyIntelligenceProfileResponse> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const res = await fetchWithTimeout(`${baseUrl}/company-intelligence/${cacheId}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
    });

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to get company intelligence profile";
        throw new Error(message);
    }

    return json?.data;
}

export async function saveCompanyToCrm(
    token: string,
    cacheId: string
): Promise<SaveToCrmResponse> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const res = await fetchWithTimeout(`${baseUrl}/company-intelligence/${cacheId}/save-to-crm`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
    });

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to save company to CRM";
        throw new Error(message);
    }

    return json?.data;
}

export async function enrichCompanySocial(
    token: string,
    cacheId: string,
    pageNameOrUrl: string
): Promise<CompanySocialInfo> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const res = await fetchWithTimeout(`${baseUrl}/company-intelligence/${cacheId}/enrich-social`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ page_name_or_url: pageNameOrUrl }),
    });

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to look up Facebook/Instagram Page";
        throw new Error(message);
    }

    return json?.data;
}

// Fase E manual trigger: refresh follower/verified metrics for every social
// handle already stored on the cache row (no request body - the API reads
// the handles from its own columns and persists results under
// raw_data.social_profiles).
export async function enrichSocialProfiles(
    token: string,
    cacheId: string
): Promise<SocialProfilesEnrichResponse> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const res = await fetchWithTimeout(
        `${baseUrl}/company-intelligence/${cacheId}/enrich-social-profiles`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to refresh social data";
        throw new Error(message);
    }

    return json?.data;
}

// On-demand crawl of a company's own website (robots.txt honored, max 5
// pages) - fills empty contact/social columns and detects technology
// signals. Runs asynchronously server-side: the response's
// raw_data.website_crawl.status is "queued" right after this call unless an
// unexpired result (< 24h) was already on file, in which case it comes back
// "completed" immediately with no new crawl performed. Callers should poll
// getCompanyIntelligenceProfile() while status is "queued" (see
// WebsiteIntelligenceCard).
export async function crawlCompanyWebsite(
    token: string,
    cacheId: string
): Promise<CompanyIntelligenceProfileResponse> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const res = await fetchWithTimeout(`${baseUrl}/company-intelligence/${cacheId}/crawl-website`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
    });

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message = json?.error?.message || json?.message || "Failed to crawl website";
        throw new Error(message);
    }

    return json?.data;
}

// Search Assist paste-back: PATCH one or more social profile links onto a
// cache row. The API canonicalizes what it stores and refuses individual
// LinkedIn /in/ URLs with an explanatory message - surface that message
// verbatim, it tells the user exactly what to paste instead.
export async function updateSocialLinks(
    token: string,
    cacheId: string,
    updates: SocialLinksUpdatePayload
): Promise<SocialLinksValues> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const res = await fetchWithTimeout(`${baseUrl}/company-intelligence/${cacheId}/social-links`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updates),
    });

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message = json?.error?.message || json?.message || "Failed to save social link";
        throw new Error(message);
    }

    return json?.data;
}

export async function bulkSaveCompaniesToCrm(
    token: string,
    cacheIds: string[]
): Promise<any> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const res = await fetchWithTimeout(`${baseUrl}/company-intelligence/save-to-crm`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ cache_ids: cacheIds }),
    });

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to bulk save companies to CRM";
        throw new Error(message);
    }

    return json?.data;
}

export async function importCompanies(
    token: string,
    payload: CompanyBulkImportPayload
): Promise<CompanyBulkImportResponse> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const res = await fetchWithTimeout(`${baseUrl}/company-intelligence/bulk`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
        // Enqueue validates + dedups up to 5,000 rows synchronously before
        // returning 201 — give it more room than the 45s default.
        timeout: 120000,
    });

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to import companies";
        throw new Error(message);
    }

    return json?.data;
}

export async function getImportJob(
    token: string,
    jobId: string
): Promise<CompanyImportJobResponse> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const res = await fetchWithTimeout(`${baseUrl}/company-intelligence/bulk/${jobId}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
    });

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to get import job status";
        throw new Error(message);
    }

    return json?.data;
}

export async function getImportJobs(
    token: string,
    params: {
        page?: number;
        limit?: number;
        search?: string;
    }
): Promise<CompanyImportJobListResponse> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    const query = new URLSearchParams();

    if (params.page) query.append("page", params.page.toString());
    if (params.limit) query.append("limit", params.limit.toString());
    if (params.search) query.append("search", params.search);

    const res = await fetchWithTimeout(
        `${baseUrl}/company-intelligence/bulk?${query.toString()}`,
        {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to get import jobs";
        throw new Error(message);
    }

    return json?.data;
}

export async function getImportJobCompanies(
    token: string,
    jobId: string,
    params: {
        page?: number;
        limit?: number;
    }
): Promise<CompanyImportJobCompaniesResponse> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    const query = new URLSearchParams();

    if (params.page) query.append("page", params.page.toString());
    if (params.limit) query.append("limit", params.limit.toString());

    const res = await fetchWithTimeout(
        `${baseUrl}/company-intelligence/bulk/${jobId}/companies?${query.toString()}`,
        {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to get import job companies";
        throw new Error(message);
    }

    return json?.data;
}

export async function updateImportJobAction(
    token: string,
    jobId: string,
    action: CompanyImportJobAction
): Promise<CompanyImportJobResponse> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const res = await fetchWithTimeout(`${baseUrl}/company-intelligence/bulk/${jobId}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action }),
    });

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || `Failed to ${action} import job`;
        throw new Error(message);
    }

    return json?.data;
}

export async function getSourcesStatus(
    token: string
): Promise<SourcesStatusResponse> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const res = await fetchWithTimeout(`${baseUrl}/company-intelligence/sources-status`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
    });

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to get data sources status";
        throw new Error(message);
    }

    return json?.data;
}

export async function getMyTargetCompanies(
    token: string,
    params: {
        industry?: string[];
        location?: string[];
        search?: string;
        // EXACT source values (google_maps, serpapi, ...) - the Saved tab's
        // Source filter expands each picked display group into these.
        sources?: string[];
        page?: number;
        limit?: number;
        sort_by?: string;
        sort_order?: "asc" | "desc";
    }
): Promise<import("@/lib/types/company-intelligence").MyTargetCompaniesResponse> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    const query = new URLSearchParams();

    if (params.industry && params.industry.length > 0) {
        params.industry.forEach((ind) => query.append("industry", ind));
    }
    if (params.location && params.location.length > 0) {
        params.location.forEach((loc) => query.append("location", loc));
    }
    if (params.sources && params.sources.length > 0) {
        params.sources.forEach((source) => query.append("sources", source));
    }
    if (params.search) query.append("search", params.search);
    if (params.page) query.append("page", params.page.toString());
    if (params.limit) query.append("limit", params.limit.toString());
    if (params.sort_by) {
        query.append("sort_by", params.sort_by);
        query.append("sort_order", params.sort_order ?? "asc");
    }

    const res = await fetchWithTimeout(
        `${baseUrl}/company-intelligence/my-target-companies?${query.toString()}`,
        {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to get my target companies";
        throw new Error(message);
    }

    return json?.data;
}

export async function deleteTargetCompany(
    token: string,
    id: string
): Promise<void> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const res = await fetchWithTimeout(`${baseUrl}/company-intelligence/my-target-companies/${id}`, {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
    });

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to delete target company";
        throw new Error(message);
    }
}

/**
 * PATCH /company-intelligence/my-target-companies/{id}/custom-fields (Phase 1).
 * Merge semantics: the keys sent are laid over the stored map, then the whole
 * map is validated strictly against the tenant's `crm_company` definitions.
 * Gated on `companies` (the module's write grant), not the read pair.
 *
 * Errors carry `code`/`details`/`status` like the catalogue clients so the
 * card can place `details.errors[].field` under the matching control.
 */
export async function updateCrmCompanyCustomFields(
    token: string,
    crmCompanyId: string,
    customFields: Record<string, unknown>
): Promise<{ id: string; custom_fields: Record<string, unknown> }> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    const res = await fetchWithTimeout(
        `${baseUrl}/company-intelligence/my-target-companies/${crmCompanyId}/custom-fields`,
        {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ custom_fields: customFields }),
        }
    );
    if (res.status === 401) throw new Error("UNAUTHORIZED");
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json?.success === false) {
        const err = new Error(
            json?.error?.message || json?.message || "Failed to update company custom fields"
        ) as Error & { code?: string; details?: unknown; status?: number };
        if (json?.error && typeof json.error === "object") {
            err.code = typeof json.error.code === "string" ? json.error.code : undefined;
            err.details = json.error.details;
        }
        err.status = res.status;
        throw err;
    }
    return json?.data;
}

export async function getMyTargetCompany(
    token: string,
    id: string
): Promise<any> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const res = await fetchWithTimeout(`${baseUrl}/company-intelligence/my-target-companies/${id}`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
    });

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to get target company details";
        throw new Error(message);
    }

    return json?.data;
}

export async function getIndividualIntelligence(
    token: string,
    params: import("@/lib/types/individual-intelligence").IndividualIntelligenceParams
): Promise<import("@/lib/types/individual-intelligence").IndividualIntelligenceResponse['data']> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;
    const query = new URLSearchParams();

    if (params.industry) query.append("industry", params.industry);
    if (params.location) query.append("location", params.location);
    if (params.search) query.append("search", params.search);
    if (params.page) query.append("page", params.page.toString());
    if (params.limit) query.append("limit", params.limit.toString());

    const res = await fetchWithTimeout(
        `${baseUrl}/company-intelligence/individual?${query.toString()}`,
        {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
            },
        }
    );

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to fetch individual intelligence";
        throw new Error(message);
    }

    return json?.data;
}

export async function saveContactsToCrm(
    token: string,
    payload: import("@/lib/types/individual-intelligence").SaveContactsPayload
): Promise<import("@/lib/types/individual-intelligence").SaveContactsResponse['data']> {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    const res = await fetchWithTimeout(`${baseUrl}/company-intelligence/individual/save-to-contact`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
    });

    const json = await res.json();

    if (res.status === 401) {
        throw new Error("UNAUTHORIZED");
    }

    if (!res.ok || json?.success === false) {
        const message =
            json?.error?.message || json?.message || "Failed to save contacts to CRM";
        throw new Error(message);
    }

    return json?.data;
}
