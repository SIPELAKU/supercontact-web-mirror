// lib/types/knowledge.ts
//
// Phase 6 Help Center / Knowledge Base. Mirrors the backend contracts under the
// `/knowledge` prefix - every list/detail endpoint returns its payload under
// the standard `{ success, data, error }` envelope's `.data`.

import type { PageMarkers } from "@/lib/utils/pageDetection";

export type KbArticleStatus = "draft" | "published" | "archived";

export interface KbCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  position: number;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  /** What deleting it takes along (BE 1.157.0); absent on older backends. */
  section_count?: number;
  article_count?: number;
  published_article_count?: number;
}

/** POST /knowledge/categories/bulk-delete: what was removed in one go. */
export interface KbCategoryBulkDeleteReport {
  deleted_categories: number;
  deleted_sections: number;
  deleted_articles: number;
}

export interface KbSection {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface KbArticleSummary {
  id: string;
  section_id: string | null;
  category_id: string | null;
  title: string;
  slug: string;
  excerpt: string | null;
  status: KbArticleStatus;
  locale: string;
  translation_group_id: string | null;
  labels: string[];
  author_id: string | null;
  author_name: string | null;
  is_public: boolean;
  view_count: number;
  helpful_count: number;
  not_helpful_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface KbArticle extends KbArticleSummary {
  body: string;
  last_edited_by_id: string | null;
  /** Page detection: the page markers per mode (`{ url: [...] }`). Absent on
   *  backends without the feature. */
  page_markers?: PageMarkers;
  /** Questions & answers about this article; all of them, in this order, are
   *  the buttons on the widget's product card. Absent on backends without the feature. */
  faq_items?: KbFaqItem[];
}

/** One question with its answer. `id` is set by the BE and kept across saves. */
export interface KbFaqItem {
  id?: string;
  question: string;
  answer: string;
}

/** GET /knowledge/page-detection: modes in use by at least one widget. */
export interface KbPageDetectionInfo {
  active_modes: string[];
}

/** Article content the AI reads; sent as is, so it works on unsaved drafts. */
export interface KbFaqAiSource {
  title: string;
  body: string;
  excerpt?: string | null;
  locale?: string;
}

export interface KbFaqQuestionsRequest extends KbFaqAiSource {
  existing_questions: string[];
  count?: number;
}

export interface KbFaqQuestionsResponse {
  available: boolean;
  questions: string[];
}

export interface KbFaqAnswerRequest extends KbFaqAiSource {
  question: string;
}

export interface KbFaqAnswerResponse {
  available: boolean;
  answer: string;
  /** "not_in_article" when the article does not cover the question. */
  reason?: string | null;
}

export interface KbArticleVersion {
  id: string;
  article_id: string;
  version_number: number;
  title: string;
  body: string;
  excerpt: string | null;
  edited_by_id: string | null;
  created_at: string;
}

export interface KbArticleAiAdaptResponse {
  available: boolean;
  suggested_body: string | null;
}

export interface KbSearchHit {
  article_id: string;
  title: string;
  slug: string;
  section_id: string | null;
  category_id: string | null;
  excerpt: string | null;
  snippet: string;
  rank: number;
  locale: string;
}

// The flags endpoints' exact payload isn't fully specced; kept permissive but
// typed so the moderation UI can render what the backend returns.
export interface KbFlag {
  id: string;
  article_id: string;
  article_title?: string | null;
  reason: string;
  status: string;
  created_by_id?: string | null;
  created_by_name?: string | null;
  resolved_by_id?: string | null;
  resolved_at?: string | null;
  created_at: string;
  updated_at?: string;
}

// ---- Template packs (KB Industry Starter Packs) ------------------------------

export interface KbTemplateVariable {
  key: string;
  label: string;
  example?: string | null;
}

// One node of the gallery preview tree: category name -> section names only.
export interface KbTemplatePreviewCategory {
  name: string;
  sections: string[];
}

export interface KbTemplateCounts {
  categories: number;
  sections: number;
  articles: number;
}

export interface KbTemplatePack {
  id: string;
  name: string;
  description: string | null;
  industry: string;
  version: number | string;
  variables: KbTemplateVariable[];
  locales: string[];
  counts: KbTemplateCounts;
  preview: KbTemplatePreviewCategory[];
}

export interface InstallKbTemplateRequest {
  locale: string;
  variables?: Record<string, string>;
  install_as?: "draft" | "published";
  public_defaults?: boolean;
}

export interface KbTemplateInstallResult {
  created: KbTemplateCounts;
  skipped: KbTemplateCounts;
  unsubstituted_variables: string[];
}

// ---- Request payloads --------------------------------------------------------

export interface CreateKbCategoryRequest {
  name: string;
  description?: string | null;
  icon?: string | null;
  is_public?: boolean;
  position?: number;
}

export type UpdateKbCategoryRequest = Partial<CreateKbCategoryRequest>;

export interface CreateKbSectionRequest {
  category_id: string;
  name: string;
  description?: string | null;
  position?: number;
}

export type UpdateKbSectionRequest = Partial<
  Pick<CreateKbSectionRequest, "category_id" | "name" | "description" | "position">
>;

export interface CreateKbArticleRequest {
  section_id?: string | null;
  title: string;
  body: string;
  excerpt?: string | null;
  locale?: string;
  labels?: string[];
  is_public?: boolean;
  /** Only the modes sent are replaced; the others are left as they are. */
  page_markers?: PageMarkers;
  faq_items?: KbFaqItem[];
}

export interface UpdateKbArticleRequest {
  section_id?: string | null;
  title?: string;
  body?: string;
  excerpt?: string | null;
  locale?: string;
  labels?: string[];
  is_public?: boolean;
  /** Only the modes sent are replaced; the others are left as they are. */
  page_markers?: PageMarkers;
  faq_items?: KbFaqItem[];
}

export interface KbArticleListParams {
  status?: KbArticleStatus | "";
  section_id?: string;
  q?: string;
  locale?: string;
  limit?: number;
  offset?: number;
}

export interface KbFeedbackRequest {
  is_helpful: boolean;
  comment?: string;
}

export interface KbFlagRequest {
  reason: string;
}

/** Exactly one selector is honoured by the API. `all_drafts` is never the
 *  default: publishing a whole knowledge base should not be reachable by
 *  forgetting a field. */
export interface KbBulkPublishRequest {
  article_ids?: string[];
  category_ids?: string[];
  all_drafts?: boolean;
}

export interface KbBulkPublishReport {
  published: number;
  /** Already published - the call is idempotent, they are not re-stamped. */
  skipped: number;
  /** Archived articles named explicitly. Archiving is a retraction, so bulk
   *  publish never resurrects one; it reports instead of silently doing
   *  nothing. */
  skipped_archived: number;
  failed: { article_id: string; error: string }[];
}

export interface KbBulkStatusRequest {
  status: KbArticleStatus;
  article_ids?: string[];
  category_ids?: string[];
  all_matching?: boolean;
}

export interface KbBulkStatusReport {
  status: string;
  /** Articles this call actually moved. */
  changed: number;
  /** Already in the target status - idempotent, not re-stamped. */
  skipped: number;
  /** Named explicitly but cannot make that transition, e.g. an archived
   *  article asked to publish. Archiving is a retraction, so bulk publish
   *  never resurrects one. */
  skipped_ineligible: number;
  failed: { article_id: string; error: string }[];
}
