// lib/constants/quotation-status.ts
//
// Single source of truth for quotation status handling.
//
// These six strings are the exact canonical values of the API's
// `QuotationStatus` StrEnum (app/models/quotation_model.py). Responses are
// always canonical - the API folds its two legacy spellings on the way out -
// but a legacy value can still reach the web as INPUT: a list URL bookmarked
// before the rename (`?f=quotation_status:Pending`). It is normalised here,
// in one place, so the chip, the list filter and the detail page can never
// disagree about what a status means.
//
// The capability helpers mirror the API's own guards (E3 / D2.7) so the UI
// is neither stricter nor looser than the server it talks to.
//
// Labels and blocked-action reasons take the dictionary text
// (`t.quotations.statuses` / `t.quotations.blocked`); the default is English.

import { en } from './i18n/en';
import type { Dictionary } from './i18n/en';
import type { QuotationApprovalStatus } from '../types/Quotation';

export const QUOTATION_STATUS = {
  DRAFT: 'draft',
  PENDING_APPROVAL: 'pending_approval',
  SENT: 'sent',
  ACCEPTED: 'accepted',
  REJECTED: 'rejected',
  EXPIRED: 'expired',
} as const;

export type QuotationStatusValue =
  (typeof QUOTATION_STATUS)[keyof typeof QUOTATION_STATUS];

/** A label per canonical value: `t.quotations.statuses`. */
export type QuotationStatusLabels = Record<QuotationStatusValue, string>;

/** The reasons a list action is disabled: `t.quotations.blocked`. */
export type QuotationBlockedText = Dictionary['quotations']['blocked'];

const STATUS_LABELS_EN: QuotationStatusLabels = en.quotations.statuses;
const BLOCKED_EN: QuotationBlockedText = en.quotations.blocked;

export type QuotationChipColor =
  | 'default'
  | 'primary'
  | 'info'
  | 'success'
  | 'warning'
  | 'error';

export interface QuotationStatusMeta {
  value: string;
  label: string;
  color: QuotationChipColor;
}

/** Label (English) and chip colour per canonical value, in filter-dropdown order. */
export const QUOTATION_STATUSES: Record<QuotationStatusValue, QuotationStatusMeta> = {
  [QUOTATION_STATUS.DRAFT]: { value: 'draft', label: STATUS_LABELS_EN.draft, color: 'default' },
  [QUOTATION_STATUS.PENDING_APPROVAL]: {
    value: 'pending_approval',
    label: STATUS_LABELS_EN.pending_approval,
    color: 'warning',
  },
  [QUOTATION_STATUS.SENT]: { value: 'sent', label: STATUS_LABELS_EN.sent, color: 'info' },
  [QUOTATION_STATUS.ACCEPTED]: { value: 'accepted', label: STATUS_LABELS_EN.accepted, color: 'success' },
  [QUOTATION_STATUS.REJECTED]: { value: 'rejected', label: STATUS_LABELS_EN.rejected, color: 'error' },
  [QUOTATION_STATUS.EXPIRED]: { value: 'expired', label: STATUS_LABELS_EN.expired, color: 'default' },
};

/** The filter options with the labels of the app language. */
export function quotationStatusOptions(
  labels: QuotationStatusLabels = STATUS_LABELS_EN
): QuotationStatusMeta[] {
  return QUOTATION_STATUS_OPTIONS.map((meta) => ({
    ...meta,
    label: labels[meta.value as QuotationStatusValue],
  }));
}

/** Every canonical value, in the order they make sense in a filter dropdown. */
export const QUOTATION_STATUS_OPTIONS: QuotationStatusMeta[] = Object.values(QUOTATION_STATUSES);

/**
 * Mirrors the API's `LEGACY_STATUS_MAP`: the only two spellings that pre-date
 * the rename. `Pending` was "sent to the customer", never "draft".
 */
const LEGACY_STATUS_MAP: Record<string, QuotationStatusValue> = {
  Pending: QUOTATION_STATUS.SENT,
  Accepted: QUOTATION_STATUS.ACCEPTED,
};

export function isQuotationStatus(value: unknown): value is QuotationStatusValue {
  return (
    typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(QUOTATION_STATUSES, value)
  );
}

/**
 * Canonical spelling for anything that might name a status: `Pending` ->
 * `sent`, `Accepted` -> `accepted`, canonical values unchanged. Anything else
 * comes back untouched, so an unexpected value shows as itself instead of
 * being silently mistaken for a status it is not.
 */
export function normalizeQuotationStatus(value: string | null | undefined): string {
  if (!value) return '';
  if (isQuotationStatus(value)) return value;
  return LEGACY_STATUS_MAP[value] ?? value;
}

/** Tolerant lookup: unknown values keep their raw label and a neutral chip. */
export function quotationStatusMeta(
  value: string | null | undefined,
  labels: QuotationStatusLabels = STATUS_LABELS_EN
): QuotationStatusMeta {
  const normalized = normalizeQuotationStatus(value);
  if (isQuotationStatus(normalized)) {
    return { ...QUOTATION_STATUSES[normalized], label: labels[normalized] };
  }
  return { value: normalized, label: normalized || '-', color: 'default' };
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/**
 * What the chip shows. A `sent` quotation whose expiry date has already
 * passed is shown as "Kedaluwarsa". This is a DISPLAY-ONLY hint: the API
 * never writes `expired` in Phase 0, so the row still filters as `sent` and
 * can still be marked accepted or rejected.
 */
export function displayQuotationStatus(
  status: string | null | undefined,
  expireDate?: string | Date | null,
  now: Date = new Date(),
  labels: QuotationStatusLabels = STATUS_LABELS_EN
): QuotationStatusMeta {
  const meta = quotationStatusMeta(status, labels);
  if (meta.value === QUOTATION_STATUS.SENT && expireDate) {
    const expiry = expireDate instanceof Date ? expireDate : new Date(expireDate);
    if (!Number.isNaN(expiry.getTime()) && expiry.getTime() < startOfDay(now)) {
      return quotationStatusMeta(QUOTATION_STATUS.EXPIRED, labels);
    }
  }
  return meta;
}

// ── List filter → GET /quotations query ────────────────────────────────────

/** The part of GET /quotations' query that the status and date filters decide. */
export interface QuotationListFilterQuery {
  /** Canonical server value; undefined when no status filter is active. */
  quotation_status?: string;
  /** `YYYY-MM-DD` from the date-range filter, or an ISO instant (see below). */
  date_from?: string;
  date_to?: string;
}

/**
 * The last instant that still counts as "Kedaluwarsa" at `now`: the
 * millisecond before local midnight today, as an ISO string for the API's
 * `date_to` (a datetime; `expire_date` is timestamptz). It is derived from the
 * same `startOfDay` displayQuotationStatus uses, so the server's
 * `expire_date <= date_to` is exactly the chip's `expiry < startOfDay(now)` -
 * for any stored time of day and any browser timezone. A bare `YYYY-MM-DD`
 * would not be: the API reads it as UTC midnight and would miss a row that
 * expires later that same day while its chip already reads Kedaluwarsa.
 */
export function expiredQuotationUpperBound(now: Date = new Date()): string {
  return new Date(startOfDay(now) - 1).toISOString();
}

/**
 * Translate the list's status filter (with the `expire_date` range) into what
 * GET /quotations understands.
 *
 * `expired` exists only on the client. The API never writes it in Phase 0
 * (spec A14); it is what displayQuotationStatus shows for a `sent` row whose
 * expiry has passed. Sent verbatim it matched no row, so filtering by the
 * status the chip had just shown always came back empty. It goes out as
 * `sent` with `date_to` capped at expiredQuotationUpperBound(now): a
 * user-chosen `date_to` that is earlier is kept, a later one is tightened.
 * Every other value is normalised (legacy `Pending`/`Accepted` fold onto their
 * canonical spelling) and the range is passed through as given.
 */
export function quotationListFilterQuery(
  statusFilterValue: string | null | undefined,
  dateRange?: [string | undefined, string | undefined] | null,
  now: Date = new Date()
): QuotationListFilterQuery {
  const status = normalizeQuotationStatus(statusFilterValue) || undefined;
  const query: QuotationListFilterQuery = {
    quotation_status: status,
    date_from: dateRange?.[0] || undefined,
    date_to: dateRange?.[1] || undefined,
  };
  if (status !== QUOTATION_STATUS.EXPIRED) return query;

  const cap = expiredQuotationUpperBound(now);
  const userTo = query.date_to ? new Date(query.date_to).getTime() : NaN;
  const keepUserTo = !Number.isNaN(userTo) && userTo <= new Date(cap).getTime();
  return {
    ...query,
    quotation_status: QUOTATION_STATUS.SENT,
    date_to: keepUserTo ? query.date_to : cap,
  };
}

// ── Capabilities, mirroring the API ────────────────────────────────────────

/** API: `PUT /quotations/{id}` is allowed only while the row is `draft`. */
export function canEditQuotation(status: string | null | undefined): boolean {
  return normalizeQuotationStatus(status) === QUOTATION_STATUS.DRAFT;
}

/** API: `POST /quotations/{id}/status` transitions only from `sent`. */
export function canDecideQuotation(status: string | null | undefined): boolean {
  return normalizeQuotationStatus(status) === QUOTATION_STATUS.SENT;
}

// ── Phase 4 governance capabilities ────────────────────────────────────────
//
// Each one mirrors a server guard one-for-one (spec E5/E6/E8). They are
// deliberately PURE and take every input explicitly - the caller's grants and
// whether the caller is the requester come from the response, never from a
// second fetch - so the whole set is testable without a DOM or a token.

/** API: `POST /quotations/{id}/submit` is allowed only from `draft` (E5.1). */
export function canSubmitForApproval(status: string | null | undefined): boolean {
  return normalizeQuotationStatus(status) === QUOTATION_STATUS.DRAFT;
}

/**
 * API: `POST /quotations/{id}/recall` (E5.4) - the REQUESTER cancels their own
 * pending request. A second person cannot recall it; they approve or reject.
 */
export function canRecallQuotation(
  status: string | null | undefined,
  isRequester: boolean
): boolean {
  return (
    normalizeQuotationStatus(status) === QUOTATION_STATUS.PENDING_APPROVAL && isRequester
  );
}

/**
 * API: `POST /quotations/{id}/revise` (A5 / E6.2) - allowed from `sent`,
 * `rejected` and `expired`, and refused `409 QUOTATION_ALREADY_REVISED` once
 * the row has a child.
 *
 * `hasRevision` is not optional by accident: `expired` is produced ONLY by the
 * supersede path, so every `expired` row that predates this check already has
 * a child. Without the flag the UI would offer an action the server always
 * refuses.
 */
export function canReviseQuotation(
  status: string | null | undefined,
  hasRevision: boolean
): boolean {
  if (hasRevision) return false;
  const value = normalizeQuotationStatus(status);
  return (
    value === QUOTATION_STATUS.SENT ||
    value === QUOTATION_STATUS.REJECTED ||
    value === QUOTATION_STATUS.EXPIRED
  );
}

/**
 * API: `POST /quotations/{id}/send` (E8.1) refuses anything but `sent` - which
 * includes a quotation that was just approved (A20: approval lands on `sent`,
 * before any delivery exists).
 */
export function canSendQuotation(status: string | null | undefined): boolean {
  return normalizeQuotationStatus(status) === QUOTATION_STATUS.SENT;
}

/**
 * API: `POST /quotations/{id}/approve|reject` (E5.3). The row is waiting, the
 * caller holds `quotations:approve`, and the caller is not the requester -
 * UNLESS the request was routed as a SELF-APPROVAL.
 *
 * A17 was superseded by the owner on 5 Sep 2026 and this argument is that
 * amendment. A tenant whose only `quotations:approve` holder is the requester
 * routes to itself, the approval row carries `self_approved`, and the API
 * accepts the decision. Hiding the button for that case leaves the quotation
 * stuck on `pending_approval` with recall as its only escape - which is
 * precisely the blocked single-user tenant the amendment exists to prevent,
 * and every staging tenant plus production's Superjob is exactly that shape.
 *
 * `selfApproved` defaults to false so a caller that has not been updated keeps
 * the old, stricter behaviour rather than silently opening the gate; the
 * server re-checks eligibility on every decision either way, so a stale `true`
 * from an old response still cannot approve past a second holder.
 */
export function canDecideApproval(
  status: string | null | undefined,
  canApprove: boolean,
  isRequester: boolean,
  selfApproved: boolean = false
): boolean {
  return (
    normalizeQuotationStatus(status) === QUOTATION_STATUS.PENDING_APPROVAL &&
    canApprove &&
    (!isRequester || selfApproved)
  );
}

/**
 * API: `DELETE /quotations/{id}` refuses anything but `draft` as of Phase 4
 * (A21 / E6.3). Before this guard a holder of `quotations:delete` could
 * hard-delete a `sent` parent and orphan its whole revision chain.
 */
export function canDeleteQuotation(status: string | null | undefined): boolean {
  return normalizeQuotationStatus(status) === QUOTATION_STATUS.DRAFT;
}

/**
 * Why the edit controls are frozen, in the words that tell the seller what to
 * do next: a quotation under review is waiting on someone else, while a
 * quotation that has left the building is superseded by a REVISION, not edited
 * in place.
 */
export function quotationEditBlockedReason(
  status: string | null | undefined,
  text: QuotationBlockedText = BLOCKED_EN
): string | undefined {
  if (canEditQuotation(status)) return undefined;
  if (normalizeQuotationStatus(status) === QUOTATION_STATUS.PENDING_APPROVAL) {
    return text.editPending;
  }
  return text.editNotDraft;
}

/** The same sentence for the delete control, which now carries the same guard. */
export function quotationDeleteBlockedReason(
  status: string | null | undefined,
  text: QuotationBlockedText = BLOCKED_EN
): string | undefined {
  if (canDeleteQuotation(status)) return undefined;
  if (normalizeQuotationStatus(status) === QUOTATION_STATUS.PENDING_APPROVAL) {
    return text.deletePending;
  }
  return text.deleteNotDraft;
}

/**
 * Why **Revisi** is unavailable. A row that already has a child names it, so
 * the seller looks for the newer draft instead of retrying an action the
 * server answers `409 QUOTATION_ALREADY_REVISED`.
 */
export function quotationReviseBlockedReason(
  status: string | null | undefined,
  hasRevision: boolean,
  text: QuotationBlockedText = BLOCKED_EN
): string | undefined {
  if (canReviseQuotation(status, hasRevision)) return undefined;
  if (hasRevision) return text.reviseHasRevision;
  const value = normalizeQuotationStatus(status);
  if (value === QUOTATION_STATUS.ACCEPTED) return text.reviseAccepted;
  return text.reviseOther;
}

// --- The approval queue (/sales/quotation/approvals) ------------------------

/** What the chip of a request in the approval queue says: its status, or self-approved. */
export type ApprovalChipLabel = QuotationApprovalStatus | 'selfApproved';

const APPROVAL_STATUS_COLORS: Record<QuotationApprovalStatus, QuotationChipColor> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'error',
  cancelled: 'default',
};

/**
 * The chip of a request in the approval queue: its label key
 * (`t.quotations.approvals.statuses`, or `selfApproved`) and colour. Shared
 * with the picture of the page guide, so the two cannot drift apart.
 *
 * A17: an approval the requester gave themselves never wears the plain green
 * "Disetujui" chip - that chip claims a second pair of eyes, which is exactly
 * what the flag exists to stop implying.
 */
export function approvalChip(
  status: QuotationApprovalStatus,
  selfApproved: boolean
): { label: ApprovalChipLabel; color: QuotationChipColor } {
  if (status === 'approved' && selfApproved) return { label: 'selfApproved', color: 'warning' };
  // `?? 'default'`: a status the web does not know yet still gets a chip.
  return { label: status, color: APPROVAL_STATUS_COLORS[status] ?? 'default' };
}
