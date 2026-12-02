// lib/api/knowledge.ts
//
// Phase 6 Help Center / Knowledge Base API client. Mirrors the fetch-client
// style of lib/api/omnichannel.ts: fetchWithTimeout, a 401 -> "UNAUTHORIZED"
// throw, and unwrapping the `{ success, data, error }` envelope via
// `json.data || json`.

import { fetchWithTimeout } from "./api-client";
import type {
  KbCategory,
  KbCategoryBulkDeleteReport,
  KbSection,
  KbArticle,
  KbArticleSummary,
  KbArticleVersion,
  KbArticleAiAdaptResponse,
  KbSearchHit,
  KbFlag,
  CreateKbCategoryRequest,
  UpdateKbCategoryRequest,
  CreateKbSectionRequest,
  UpdateKbSectionRequest,
  CreateKbArticleRequest,
  UpdateKbArticleRequest,
  KbArticleListParams,
  KbFeedbackRequest,
  KbFlagRequest,
  KbBulkPublishRequest,
  KbBulkPublishReport,
  KbBulkStatusRequest,
  KbBulkStatusReport,
  KbPageDetectionInfo,
  KbFaqQuestionsRequest,
  KbFaqQuestionsResponse,
  KbFaqAnswerRequest,
  KbFaqAnswerResponse,
} from "../types/knowledge";

// Re-export types for convenience (mirrors omnichannel.ts).
export type {
  KbCategory,
  KbSection,
  KbArticle,
  KbArticleSummary,
  KbArticleVersion,
  KbArticleAiAdaptResponse,
  KbSearchHit,
  KbFlag,
  CreateKbCategoryRequest,
  UpdateKbCategoryRequest,
  CreateKbSectionRequest,
  UpdateKbSectionRequest,
  CreateKbArticleRequest,
  UpdateKbArticleRequest,
  KbArticleListParams,
  KbFeedbackRequest,
  KbFlagRequest,
};

const API_BASE = `${process.env.NEXT_PUBLIC_API_URL}/knowledge`;

const authHeaders = (token: string) => ({ Authorization: `Bearer ${token}` });
const jsonHeaders = (token: string) => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${token}`,
});

// Shared response handling: 401 -> UNAUTHORIZED, non-2xx -> throw the parsed
// error body, else return the unwrapped `.data`.
async function handle<T>(res: Response, failMessage: string): Promise<T> {
  const json = await res.json().catch(() => null);
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok) throw json || new Error(failMessage);
  return (json?.data ?? json) as T;
}

async function handleList<T>(res: Response, failMessage: string): Promise<T[]> {
  const json = await res.json().catch(() => null);
  if (res.status === 401) throw new Error("UNAUTHORIZED");
  if (!res.ok) throw json || new Error(failMessage);
  const data = json?.data ?? json;
  return Array.isArray(data) ? (data as T[]) : [];
}

// ---- Categories --------------------------------------------------------------

export async function fetchKbCategories(token: string): Promise<KbCategory[]> {
  const res = await fetchWithTimeout(`${API_BASE}/categories`, { headers: authHeaders(token) });
  return handleList<KbCategory>(res, "Failed to fetch categories");
}

export async function createKbCategory(token: string, data: CreateKbCategoryRequest): Promise<KbCategory> {
  const res = await fetchWithTimeout(`${API_BASE}/categories`, {
    method: "POST",
    headers: jsonHeaders(token),
    body: JSON.stringify(data),
  });
  return handle<KbCategory>(res, "Failed to create category");
}

export async function updateKbCategory(token: string, id: string, data: UpdateKbCategoryRequest): Promise<KbCategory> {
  const res = await fetchWithTimeout(`${API_BASE}/categories/${id}`, {
    method: "PATCH",
    headers: jsonHeaders(token),
    body: JSON.stringify(data),
  });
  return handle<KbCategory>(res, "Failed to update category");
}

export async function deleteKbCategory(token: string, id: string): Promise<void> {
  const res = await fetchWithTimeout(`${API_BASE}/categories/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  await handle<unknown>(res, "Failed to delete category");
}

// All or nothing: one unknown or foreign id fails the whole request and
// nothing is deleted. Sections and articles go with their category.
export async function bulkDeleteKbCategories(
  token: string,
  categoryIds: string[],
): Promise<KbCategoryBulkDeleteReport> {
  const res = await fetchWithTimeout(`${API_BASE}/categories/bulk-delete`, {
    method: "POST",
    headers: jsonHeaders(token),
    body: JSON.stringify({ category_ids: categoryIds }),
  });
  return handle<KbCategoryBulkDeleteReport>(res, "Failed to delete categories");
}

// ---- Sections ----------------------------------------------------------------

// GET /knowledge/categories/{categoryId}/sections when scoped to a category,
// GET /knowledge/sections for the flat list.
export async function fetchKbSections(token: string, categoryId?: string): Promise<KbSection[]> {
  const url = categoryId
    ? `${API_BASE}/categories/${categoryId}/sections`
    : `${API_BASE}/sections`;
  const res = await fetchWithTimeout(url, { headers: authHeaders(token) });
  return handleList<KbSection>(res, "Failed to fetch sections");
}

export async function createKbSection(token: string, data: CreateKbSectionRequest): Promise<KbSection> {
  const res = await fetchWithTimeout(`${API_BASE}/sections`, {
    method: "POST",
    headers: jsonHeaders(token),
    body: JSON.stringify(data),
  });
  return handle<KbSection>(res, "Failed to create section");
}

export async function updateKbSection(token: string, id: string, data: UpdateKbSectionRequest): Promise<KbSection> {
  const res = await fetchWithTimeout(`${API_BASE}/sections/${id}`, {
    method: "PATCH",
    headers: jsonHeaders(token),
    body: JSON.stringify(data),
  });
  return handle<KbSection>(res, "Failed to update section");
}

export async function deleteKbSection(token: string, id: string): Promise<void> {
  const res = await fetchWithTimeout(`${API_BASE}/sections/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  await handle<unknown>(res, "Failed to delete section");
}

// ---- Articles ----------------------------------------------------------------

export async function fetchKbArticles(token: string, params: KbArticleListParams = {}): Promise<KbArticleSummary[]> {
  const qs = new URLSearchParams();
  if (params.status) qs.append("status", params.status);
  if (params.section_id) qs.append("section_id", params.section_id);
  if (params.q) qs.append("q", params.q);
  if (params.locale) qs.append("locale", params.locale);
  if (params.limit != null) qs.append("limit", String(params.limit));
  if (params.offset != null) qs.append("offset", String(params.offset));

  const res = await fetchWithTimeout(`${API_BASE}/articles?${qs.toString()}`, {
    headers: authHeaders(token),
  });
  return handleList<KbArticleSummary>(res, "Failed to fetch articles");
}

export async function fetchKbArticle(token: string, id: string): Promise<KbArticle> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/${id}`, { headers: authHeaders(token) });
  return handle<KbArticle>(res, "Failed to fetch article");
}

export async function createKbArticle(token: string, data: CreateKbArticleRequest): Promise<KbArticle> {
  const res = await fetchWithTimeout(`${API_BASE}/articles`, {
    method: "POST",
    headers: jsonHeaders(token),
    body: JSON.stringify(data),
  });
  return handle<KbArticle>(res, "Failed to create article");
}

export async function updateKbArticle(token: string, id: string, data: UpdateKbArticleRequest): Promise<KbArticle> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/${id}`, {
    method: "PATCH",
    headers: jsonHeaders(token),
    body: JSON.stringify(data),
  });
  return handle<KbArticle>(res, "Failed to update article");
}

export async function publishKbArticle(token: string, id: string): Promise<KbArticle> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/${id}/publish`, {
    method: "POST",
    headers: authHeaders(token),
  });
  return handle<KbArticle>(res, "Failed to publish article");
}

export async function bulkSetKbArticleStatus(
  token: string,
  payload: KbBulkStatusRequest
): Promise<KbBulkStatusReport> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/bulk-status`, {
    method: "POST",
    headers: { ...authHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handle<KbBulkStatusReport>(res, "Failed to update article status");
}

export async function bulkPublishKbArticles(
  token: string,
  payload: KbBulkPublishRequest
): Promise<KbBulkPublishReport> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/bulk-publish`, {
    method: "POST",
    headers: { ...authHeaders(token), "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return handle<KbBulkPublishReport>(res, "Failed to publish articles");
}

export async function unpublishKbArticle(token: string, id: string): Promise<KbArticle> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/${id}/unpublish`, {
    method: "POST",
    headers: authHeaders(token),
  });
  return handle<KbArticle>(res, "Failed to unpublish article");
}

// Draft-only Copilot suggestion - never mutates the article. The caller must
// still PATCH the article to keep the suggested body.
export async function aiAdaptKbArticle(token: string, id: string): Promise<KbArticleAiAdaptResponse> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/${id}/ai-adapt`, {
    method: "POST",
    headers: authHeaders(token),
  });
  return handle<KbArticleAiAdaptResponse>(res, "Failed to generate an AI suggestion");
}

// ---- Page detection + questions & answers ---------------------------------------

/**
 * Which page detection modes the company's widgets use. null = this API has no
 * page detection yet (404), so the editor shows neither new field.
 */
export async function fetchKbPageDetection(token: string): Promise<KbPageDetectionInfo | null> {
  const res = await fetchWithTimeout(`${API_BASE}/page-detection`, { headers: authHeaders(token) });
  if (res.status === 404) return null;
  const info = await handle<KbPageDetectionInfo>(res, "Failed to load page detection");
  return { active_modes: Array.isArray(info?.active_modes) ? info.active_modes : [] };
}

// Both AI calls read the article content from the body (not a saved id), so
// they also work on a new article; nothing is saved by them.
export async function generateKbFaqQuestions(
  token: string,
  payload: KbFaqQuestionsRequest
): Promise<KbFaqQuestionsResponse> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/ai/faq-questions`, {
    method: "POST",
    headers: jsonHeaders(token),
    body: JSON.stringify(payload),
  });
  return handle<KbFaqQuestionsResponse>(res, "Failed to generate questions");
}

export async function generateKbFaqAnswer(token: string, payload: KbFaqAnswerRequest): Promise<KbFaqAnswerResponse> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/ai/faq-answer`, {
    method: "POST",
    headers: jsonHeaders(token),
    body: JSON.stringify(payload),
  });
  return handle<KbFaqAnswerResponse>(res, "Failed to generate an answer");
}

export async function archiveKbArticle(token: string, id: string): Promise<KbArticle> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/${id}/archive`, {
    method: "POST",
    headers: authHeaders(token),
  });
  return handle<KbArticle>(res, "Failed to archive article");
}

export async function deleteKbArticle(token: string, id: string): Promise<void> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/${id}`, {
    method: "DELETE",
    headers: authHeaders(token),
  });
  await handle<unknown>(res, "Failed to delete article");
}

export async function fetchKbArticleVersions(token: string, id: string): Promise<KbArticleVersion[]> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/${id}/versions`, {
    headers: authHeaders(token),
  });
  return handleList<KbArticleVersion>(res, "Failed to fetch article versions");
}

// ---- Search ------------------------------------------------------------------

export async function searchKb(
  token: string,
  q: string,
  locale?: string,
  limit?: number
): Promise<KbSearchHit[]> {
  const qs = new URLSearchParams();
  qs.append("q", q);
  if (locale) qs.append("locale", locale);
  if (limit != null) qs.append("limit", String(limit));

  const res = await fetchWithTimeout(`${API_BASE}/search?${qs.toString()}`, {
    headers: authHeaders(token),
  });
  return handleList<KbSearchHit>(res, "Failed to search knowledge base");
}

// ---- Feedback ----------------------------------------------------------------

export async function submitKbFeedback(token: string, id: string, data: KbFeedbackRequest): Promise<void> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/${id}/feedback`, {
    method: "POST",
    headers: jsonHeaders(token),
    body: JSON.stringify(data),
  });
  await handle<unknown>(res, "Failed to submit feedback");
}

// ---- Flags -------------------------------------------------------------------

export async function flagKbArticle(token: string, id: string, data: KbFlagRequest): Promise<KbFlag> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/${id}/flag`, {
    method: "POST",
    headers: jsonHeaders(token),
    body: JSON.stringify(data),
  });
  return handle<KbFlag>(res, "Failed to flag article");
}

export async function fetchKbFlags(token: string, status: string = "open"): Promise<KbFlag[]> {
  const qs = new URLSearchParams();
  if (status) qs.append("status", status);
  const res = await fetchWithTimeout(`${API_BASE}/flags?${qs.toString()}`, {
    headers: authHeaders(token),
  });
  return handleList<KbFlag>(res, "Failed to fetch flags");
}

export async function resolveKbFlag(token: string, id: string): Promise<KbFlag> {
  const res = await fetchWithTimeout(`${API_BASE}/flags/${id}/resolve`, {
    method: "POST",
    headers: authHeaders(token),
  });
  return handle<KbFlag>(res, "Failed to resolve flag");
}

export async function attachQuestionToKbArticle(
  token: string,
  articleId: string,
  question: string,
  keywords?: string[],
): Promise<KbArticle> {
  const res = await fetchWithTimeout(
    `${API_BASE}/articles/${articleId}/attach-question`,
    {
      method: "POST",
      headers: jsonHeaders(token),
      body: JSON.stringify({ question, keywords }),
    },
  );
  return handle<KbArticle>(res, "Failed to attach the question to the article");
}

// `articleIds` limits the fill to those articles (BE 1.157.0); without it the
// values go into every article that carries the placeholders. Title and
// excerpt are filled along with the body.
export async function fillKbPlaceholders(
  token: string,
  values: Record<string, string>,
  articleIds?: string[],
): Promise<{ articles_updated: number; variables_applied: string[]; articles_remaining: number }> {
  const res = await fetchWithTimeout(`${API_BASE}/articles/fill-placeholders`, {
    method: "POST",
    headers: jsonHeaders(token),
    body: JSON.stringify(articleIds ? { values, article_ids: articleIds } : { values }),
  });
  return handle(res, "Failed to fill placeholders");
}
