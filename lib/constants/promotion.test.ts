import { describe, expect, it } from 'vitest';
import {
  PROMOTION_DISCOUNT_TYPES,
  PROMOTION_NAME_MAX_LENGTH,
  PROMOTION_SCOPES,
  PROMO_CODE_MAX_LENGTH,
  PROMO_CODE_PATTERN,
} from './promotion';
import { en } from './i18n/en';
import { id } from './i18n/id';

// The dictionary labels the values by key and repeats the limits in its error
// texts, so neither may drift from the constants the form checks with.
describe('promotion texts', () => {
  const texts = [en.catalogSettings, id.catalogSettings];

  it('label every scope and discount type', () => {
    for (const { promotions } of texts) {
      expect(Object.keys(promotions.scopes)).toEqual([...PROMOTION_SCOPES]);
      expect(Object.keys(promotions.discountTypes)).toEqual([...PROMOTION_DISCOUNT_TYPES]);
    }
  });

  it('name the limits the form checks', () => {
    for (const { promotions, errors } of texts) {
      expect(promotions.errors.codeFormat).toContain(`2-${PROMO_CODE_MAX_LENGTH}`);
      expect(errors.nameTooLong).toContain(String(PROMOTION_NAME_MAX_LENGTH));
    }
    expect(PROMO_CODE_PATTERN.test('A'.repeat(PROMO_CODE_MAX_LENGTH))).toBe(true);
    expect(PROMO_CODE_PATTERN.test('A'.repeat(PROMO_CODE_MAX_LENGTH + 1))).toBe(false);
  });
});
