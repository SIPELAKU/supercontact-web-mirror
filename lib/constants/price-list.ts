// lib/constants/price-list.ts
//
// The values the price-list selects offer, in the order they show them. The
// labels are in the dictionary (`catalogSettings.priceLists.roundings` and
// `.assignments.targetTypes`), by value. Adding a member to
// `PriceListRounding` or `AssignmentTargetType` is an `npx tsc --noEmit` error
// where its label is read, and commercial-context.test.ts keeps the lists
// below in step with the dictionary.

import type { AssignmentTargetType, PriceListRounding } from "@/lib/types/PriceList";

/** Applies to any price the LIST produces, never to the catalogue fallback. */
export const PRICE_LIST_ROUNDINGS: readonly PriceListRounding[] = [
  "none",
  "unit",
  "hundred",
  "thousand",
] as const;

/**
 * All six kinds a price list can be assigned to (Phase 3). Drives both the
 * editor's kind select and the assignment table's filter.
 */
export const ASSIGNMENT_TARGET_TYPES: readonly AssignmentTargetType[] = [
  "contact",
  "crm_company",
  "customer_type",
  "segment",
  "sales_channel",
  "region",
] as const;

// The explainer's candidate levels and drop reasons are in the dictionary
// (quotationForm.explainer.levels / reasons).
