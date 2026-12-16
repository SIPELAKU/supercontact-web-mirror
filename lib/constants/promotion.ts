// lib/constants/promotion.ts
//
// COMMERCIAL Phase 5 (spec I2 / I6). The values and limits of a PROMOTION and
// its chip label, in one place, because two screens and two documents use
// them: the promotions manager, the quotation form, the PDF and the public
// acceptance page. The manager's texts are in the dictionary
// (`catalogSettings.promotions`), by value.
//
// THE ONE DISTINCTION THIS FILE EXISTS TO KEEP (spec I6):
//
//   A discount POLICY is a CEILING on what the SELLER may give away.
//   A PROMOTION is a price the COMPANY itself gives, folded into the unit
//   price BEFORE the seller's discount and OUTSIDE that ceiling.
//
// They now sit side by side in Settings > Sales, which is exactly why each
// screen carries one sentence naming the other
// (`catalogSettings.promotions.infoPolicies`, `.discountPolicies.infoPromotions`).
//
// The URL and the screens say "promosi"; the TABLE is `discount_rules`,
// because that is what the commercial plan fixed. Both names are used
// deliberately - the API paths are `/promotions`, the type names carry
// `DiscountRule`.

/** `discount_rules.scope`: what the rule bites on (spec D4). */
export type PromotionScope = "all" | "product" | "category";

/** In the order the scope select shows them. */
export const PROMOTION_SCOPES: readonly PromotionScope[] = ["all", "product", "category"] as const;

/** `discount_rules.discount_type` - the same two words a line discount uses. */
export type PromotionDiscountType = "percent" | "amount";

/** In the order the discount type select shows them. */
export const PROMOTION_DISCOUNT_TYPES: readonly PromotionDiscountType[] = ["percent", "amount"] as const;

/**
 * The promo chip's tone key. It is its own tone rather than reusing `list`,
 * because a reader must be able to tell "this line is on a company promotion"
 * from "this line came off a price list" at a glance - they are different
 * facts with different owners (spec I8).
 */
export const PROMO_CHIP_TONE = "promo" as const;

/** `"Promo LEBARAN −10%"` for the chip beside the price-source chip (spec I8). */
export function promoChipLabel(
  code: string | null | undefined,
  discountType?: PromotionDiscountType | null,
  discountValue?: string | number | null
): string {
  const label = (code ?? "").trim();
  if (!label) return "";
  if (discountType === "percent" && discountValue !== null && discountValue !== undefined) {
    const value = Number(discountValue);
    if (Number.isFinite(value) && value > 0) {
      return `Promo ${label} −${value.toLocaleString("id-ID", {
        maximumFractionDigits: 2,
      })}%`;
    }
  }
  return `Promo ${label}`;
}

/** The API's `^[A-Z0-9_-]{2,32}$` (spec D4), mirrored so the form can refuse early. */
export const PROMO_CODE_PATTERN = /^[A-Z0-9_-]{2,32}$/;
export const PROMO_CODE_MAX_LENGTH = 32;
export const PROMOTION_NAME_MAX_LENGTH = 100;
