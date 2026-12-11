"use client";

// components/quotation/QuotationApprovalCard.tsx
//
// The approval timeline on the quotation itself (Phase 4, spec I3), fed by
// `GET /quotations/{id}/approvals`.
//
// THIS IS WHY THE DECISION IS VISIBLE AT ALL. Every governance event also
// writes an `activity_logs` row, but that table is readable only through
// `/platform/activity-log` behind the backoffice grant
// `platform:audit-log:read`, and this app has no activity-log code whatsoever.
// Without this card, "the approver's decision is visible on the quote" would
// be true of the database and false of every screen a tenant user can open.
//
// It shows the thresholds FROM THE SNAPSHOT (`policy_snapshot`), never from
// the live policy: the policy that applied is frozen at submit time (A18), so
// editing it underneath a pending request must not silently rewrite the
// history of a decision already made.

import { useCallback, useEffect, useState } from "react";
import { Chip } from "@mui/material";
import { CheckCircle2, Clock, RotateCcw, ShieldQuestion, UserCheck, XCircle } from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "@/lib/context/AuthContext";
import { fetchQuotationApprovals } from "@/lib/api/quotations";
import { formatPercent } from "@/lib/helper/currency";
import { useT } from "@/lib/hooks/useT";
import { dateFnsLocale } from "@/lib/utils/dateFnsLocale";
import { formatText } from "@/lib/utils/language";
import type { Dictionary } from "@/lib/constants/i18n/en";
import type { Language } from "@/lib/constants/i18n";
import type {
  QuotationApproval,
  QuotationApprovalReason,
  QuotationApprovalStatus,
} from "@/lib/types/Quotation";

interface QuotationApprovalCardProps {
  quotationId: string;
  /**
   * Bumped by the form after submit / recall / approve / reject so the
   * timeline reloads. A number rather than a callback: the form already owns
   * "something changed", and this card owns how it reacts to it.
   */
  refreshKey?: number;
}

type CardText = Dictionary["quotationForm"]["approvalCard"];

function safeDateTime(value: string | null | undefined, language: Language): string {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : format(date, "dd MMM yyyy HH:mm", { locale: dateFnsLocale(language) });
}

type ChipMeta = {
  label: string;
  color: "warning" | "success" | "error" | "default";
  icon: React.ReactNode;
};

const STATUS_META: Record<QuotationApprovalStatus, Omit<ChipMeta, "label">> = {
  pending: { color: "warning", icon: <Clock size={16} /> },
  approved: { color: "success", icon: <CheckCircle2 size={16} /> },
  rejected: { color: "error", icon: <XCircle size={16} /> },
  cancelled: { color: "default", icon: <RotateCcw size={16} /> },
};

/**
 * A17 (owner amendment, 5 Sep 2026). A self-approval must NOT wear the plain
 * green "Approved" chip: that chip claims a second pair of eyes, and the
 * whole point of the amendment was to let a single-approver tenant proceed
 * WITH the fact recorded rather than implied away. `activity_logs` is
 * readable only through the backoffice, so this chip is the only place a
 * tenant user can ever see it.
 *
 * Only the APPROVED state is relabelled. A self-routed request that is still
 * pending is ordinary "Waiting for a decision", and one the requester cancelled or
 * rejected says exactly that.
 */
function chipMeta(approval: QuotationApproval, text: CardText): ChipMeta {
  if (approval.status === "approved" && approval.self_approved) {
    return {
      label: text.selfApproved,
      color: "warning",
      icon: <UserCheck size={16} />,
    };
  }
  const status = STATUS_META[approval.status] ? approval.status : "pending";
  return { ...STATUS_META[status], label: text.statuses[status] };
}

/** Which band of the policy fired (A1). The seller reads this to know what to
 *  change: the discount, the price, or both. An unknown code prints as it is. */
function reasonLabel(reason: QuotationApprovalReason, text: CardText): string {
  return Object.prototype.hasOwnProperty.call(text.reasons, reason)
    ? text.reasons[reason as keyof CardText["reasons"]]
    : String(reason);
}

/**
 * A threshold out of the frozen snapshot. The keys are the four policy limits
 * as `policy_snapshot` stores them; a missing or null one means NO LIMIT, and
 * is rendered as such rather than as zero - the difference is the whole point
 * of the nullable columns.
 */
function snapshotValue(
  snapshot: Record<string, unknown> | undefined,
  key: string
): string | null {
  const raw = snapshot?.[key];
  if (raw === undefined || raw === null || raw === "") return null;
  return String(raw);
}

function ThresholdList({ approval, text }: { approval: QuotationApproval; text: CardText }) {
  const labels = text.thresholds;
  const snap = approval.policy_snapshot;
  const rows: { label: string; value: string }[] = [];

  const approvalAbove = snapshotValue(snap, "approval_above_percent");
  const maxPercent = snapshotValue(snap, "max_discount_percent");
  const maxAmount = snapshotValue(snap, "max_discount_amount");
  const minMargin = snapshotValue(snap, "min_margin_percent");

  if (approvalAbove) rows.push({ label: labels.approvalAbove, value: `> ${formatPercent(approvalAbove)}%` });
  if (maxPercent) rows.push({ label: labels.maxPercent, value: `${formatPercent(maxPercent)}%` });
  if (maxAmount) rows.push({ label: labels.maxAmount, value: maxAmount });
  if (minMargin) rows.push({ label: labels.minMargin, value: `${formatPercent(minMargin)}%` });

  if (approval.requested_max_percent) {
    rows.push({
      label: labels.worstDiscount,
      value: `${formatPercent(approval.requested_max_percent)}%`,
    });
  }
  if (approval.requested_min_margin_percent) {
    rows.push({
      label: labels.lowestMargin,
      value: `${formatPercent(approval.requested_min_margin_percent)}%`,
    });
  }

  if (rows.length === 0) return null;

  return (
    <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-xs sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.label} className="flex justify-between gap-3">
          <dt className="text-gray-500">{row.label}</dt>
          <dd className="font-medium text-gray-800">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function QuotationApprovalCard({
  quotationId,
  refreshKey = 0,
}: QuotationApprovalCardProps) {
  const { t, language } = useT();
  const text = t.quotationForm.approvalCard;
  const { getToken } = useAuth();
  const [approvals, setApprovals] = useState<QuotationApproval[]>([]);
  const [loading, setLoading] = useState(true);
  // A failure here must NOT be a toast: the timeline is context, not an action,
  // and a red toast on every quotation open would train sellers to dismiss it.
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    if (!quotationId) return;
    setLoading(true);
    try {
      const token = await getToken();
      setApprovals(await fetchQuotationApprovals(token, quotationId));
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, [getToken, quotationId]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  // Nothing was ever routed for approval: the card would be noise. It is also
  // the common case - a tenant whose policy has no approval band never sees it.
  if (!loading && !failed && approvals.length === 0) return null;

  return (
    <section className="rounded-xl border border-gray-200 bg-white px-5 py-4">
      <header className="mb-3 flex items-center gap-2">
        <ShieldQuestion size={18} className="text-indigo-500" />
        <h3 className="text-sm font-semibold text-gray-900">{text.heading}</h3>
      </header>

      {loading && <p className="text-sm text-gray-500">{text.loading}</p>}

      {failed && !loading && (
        <p className="text-sm text-gray-500">
          {text.failed}{" "}
          <button type="button" className="text-indigo-600 underline" onClick={() => void load()}>
            {text.retry}
          </button>
        </p>
      )}

      {!loading && !failed && (
        <ol className="space-y-4">
          {approvals.map((approval) => {
            const meta = chipMeta(approval, text);
            return (
              <li key={approval.id} className="border-l-2 border-gray-200 pl-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Chip
                    label={meta.label}
                    color={meta.color}
                    size="small"
                    icon={<span className="ml-1 flex items-center">{meta.icon}</span>}
                  />
                  <span className="text-xs text-gray-500">
                    {formatText(text.requested, { name: approval.requester_name || text.someone })}{" "}
                    &middot; {safeDateTime(approval.requested_at, language)}
                  </span>
                </div>

                <p className="mt-1 text-sm text-gray-700">
                  {reasonLabel(approval.trigger_reason, text)}
                </p>

                <ThresholdList approval={approval} text={text} />

                {approval.status !== "pending" && (
                  <p className="mt-2 text-xs text-gray-500">
                    {approval.status === "cancelled"
                      ? text.cancelledBy
                      : formatText(approval.status === "approved" ? text.approvedBy : text.rejectedBy, {
                          name: approval.approver_name || text.approver,
                        })}{" "}
                    &middot; {safeDateTime(approval.decided_at, language)}
                  </p>
                )}

                {approval.self_approved && (
                  <p className="mt-1 text-xs text-amber-700">
                    {text.selfNote}
                  </p>
                )}

                {approval.comment && (
                  <p className="mt-2 rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-700">
                    &ldquo;{approval.comment}&rdquo;
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
