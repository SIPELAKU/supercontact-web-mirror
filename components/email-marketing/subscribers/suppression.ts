// components/email-marketing/subscribers/suppression.ts
//
// Why campaigns skip a subscriber (`suppression_reason`, API 1.199.0): they
// unsubscribed, reported an email as spam, or their address bounced for good.
// Such a subscriber stays in the list, so the list marks them; before, they
// looked like everyone else and nobody could tell why they got no campaigns.

export const SUPPRESSION_REASONS = ["unsubscribed", "complained", "hard_bounced"] as const;
export type SuppressionReason = (typeof SUPPRESSION_REASONS)[number];

export type SuppressionLabels = Record<SuppressionReason, string>;

/**
 * The mark for a subscriber, or null when campaigns reach them. A reason this
 * app does not know yet is shown as the API sends it.
 */
export function suppressionMark(
  reason: string | null | undefined,
  labels: SuppressionLabels
): { label: string; color: "warning" | "error" } | null {
  if (!reason) return null;
  const known = (SUPPRESSION_REASONS as readonly string[]).includes(reason);
  return {
    label: known ? labels[reason as SuppressionReason] : reason,
    // Unsubscribing is the person's choice; spam reports and bounces are problems.
    color: reason === "unsubscribed" ? "warning" : "error",
  };
}
