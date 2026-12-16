import { describe, expect, it } from 'vitest';
import {
  CRM_IMPORT_LEVELS,
  LINKABLE_SALES_CHANNEL_TYPES,
  COMMERCIAL_NAME_MAX_LENGTH,
  CUSTOMER_TYPE_CODE_MAX_LENGTH,
  MAX_REGION_DEPTH_INDEX,
  MAX_SEGMENT_CLAUSES,
  REGION_CODE_MAX_LENGTH,
  REGION_LEVELS,
  REGION_NAME_MAX_LENGTH,
  SALES_CHANNEL_CODE_MAX_LENGTH,
  SALES_CHANNEL_TYPES,
  SEGMENT_CLAUSE_OPERATORS,
  SEGMENT_CODE_MAX_LENGTH,
  SEGMENT_CUSTOM_FIELD_OPS,
  SEGMENT_FIELD_OPS,
  SEGMENT_FIELD_OPTIONS,
  canLinkOmnichannelAccount,
} from './commercial-context';
import { en } from './i18n/en';
import { id } from './i18n/id';
import { ASSIGNMENT_TARGET_TYPES, PRICE_LIST_ROUNDINGS } from './price-list';

// These are the `Record<>` tripwires spec I1/I3 asks for: a union that grows
// without its labels is a tsc error, and these assertions pin the CONTENT the
// compiler cannot check - that the lists mirror the API's own constants and
// the dictionary labels every value in them.

const texts = [en.catalogSettings, id.catalogSettings];

describe('limits named in the form checks', () => {
  it('are the real ones', () => {
    for (const text of texts) {
      for (const max of [CUSTOMER_TYPE_CODE_MAX_LENGTH, SEGMENT_CODE_MAX_LENGTH, SALES_CHANNEL_CODE_MAX_LENGTH, REGION_CODE_MAX_LENGTH]) {
        expect(text.errors.codeFormat).toContain(String(max));
      }
      expect(text.errors.nameTooLong).toContain(String(COMMERCIAL_NAME_MAX_LENGTH));
      expect(text.regions.nameTooLong).toContain(String(REGION_NAME_MAX_LENGTH));
      expect(text.regions.tooDeep).toContain(String(MAX_REGION_DEPTH_INDEX + 1));
      expect(text.segments.criteriaErrors.tooMany).toContain(String(MAX_SEGMENT_CLAUSES));
    }
  });
});

describe('sales channel types', () => {
  it('carries the API\'s seven values, and only those', () => {
    expect([...SALES_CHANNEL_TYPES].sort()).toEqual(
      ['direct', 'email', 'field_sales', 'marketplace', 'reseller', 'web_widget', 'whatsapp'].sort()
    );
    for (const text of texts) expect(Object.keys(text.channels.types)).toEqual([...SALES_CHANNEL_TYPES]);
  });

  it('lets exactly the three overlapping types carry an omnichannel account', () => {
    // The sales `channel_type` vocabulary and the omnichannel `ChannelType`
    // one overlap in exactly these three (spec A25).
    expect([...LINKABLE_SALES_CHANNEL_TYPES].sort()).toEqual(['email', 'web_widget', 'whatsapp']);
    expect(canLinkOmnichannelAccount('whatsapp')).toBe(true);
    expect(canLinkOmnichannelAccount('web_widget')).toBe(true);
    expect(canLinkOmnichannelAccount('email')).toBe(true);
    expect(canLinkOmnichannelAccount('marketplace')).toBe(false);
    expect(canLinkOmnichannelAccount('reseller')).toBe(false);
    expect(canLinkOmnichannelAccount('field_sales')).toBe(false);
    expect(canLinkOmnichannelAccount('direct')).toBe(false);
  });

  it('names the refusing type in the reason, never a silent disable', () => {
    for (const text of texts) expect(text.channels.linkDisabled).toContain('{type}');
  });
});

describe('region levels', () => {
  it('carries the API\'s five values, and only those', () => {
    expect([...REGION_LEVELS].sort()).toEqual(
      ['country', 'custom', 'kabupaten', 'kecamatan', 'province'].sort()
    );
    for (const text of texts) expect(Object.keys(text.regions.levels)).toEqual([...REGION_LEVELS]);
  });

  it('scans the three geography levels the CRM importer knows', () => {
    // `custom` and `country` are never matched from crm_companies text.
    expect([...CRM_IMPORT_LEVELS]).toEqual(['province', 'kabupaten', 'kecamatan']);
    for (const level of CRM_IMPORT_LEVELS) expect(REGION_LEVELS).toContain(level);
  });
});

describe('segment criteria whitelist', () => {
  it('offers exactly the seven base fields the API allows', () => {
    expect(SEGMENT_FIELD_OPTIONS.map((option) => option.value).sort()).toEqual(
      [
        'accepted_quotations_amount_365d',
        'accepted_quotations_count_365d',
        'customer_type',
        'lead_status',
        'region',
        'sales_channel',
        'tags',
      ].sort()
    );
  });

  it('keeps SEGMENT_FIELD_OPS, the options list and the labels in step', () => {
    const opsKeys = Object.keys(SEGMENT_FIELD_OPS).sort();
    expect(SEGMENT_FIELD_OPTIONS.map((option) => option.value).sort()).toEqual(opsKeys);
    for (const { segments } of texts) {
      expect(Object.keys(segments.builder.fields).sort()).toEqual(opsKeys);
      expect(Object.keys(segments.builder.hints).sort()).toEqual(opsKeys);
    }
  });

  it('gives every field at least one operator, all from the closed five', () => {
    const known = [...SEGMENT_CLAUSE_OPERATORS].sort();
    expect(known).toEqual(['contains', 'eq', 'gte', 'in', 'lte']);
    for (const { segments } of texts) expect(Object.keys(segments.builder.operators).sort()).toEqual(known);
    for (const [field, ops] of Object.entries(SEGMENT_FIELD_OPS)) {
      expect(ops.length, field).toBeGreaterThan(0);
      for (const op of ops) expect(known).toContain(op);
    }
    for (const op of SEGMENT_CUSTOM_FIELD_OPS) expect(known).toContain(op);
  });

  it('gives the two aggregates numeric operators and no set operator', () => {
    for (const field of ['accepted_quotations_count_365d', 'accepted_quotations_amount_365d'] as const) {
      expect(SEGMENT_FIELD_OPS[field]).toEqual(['eq', 'gte', 'lte']);
      expect(SEGMENT_FIELD_OPTIONS.find((option) => option.value === field)?.numeric).toBe(true);
    }
  });

  it('marks only the aggregates numeric, so the rest get pickers', () => {
    const numeric = SEGMENT_FIELD_OPTIONS.filter((option) => option.numeric).map((o) => o.value);
    expect(numeric.sort()).toEqual(['accepted_quotations_amount_365d', 'accepted_quotations_count_365d']);
  });

  it('states what tags and lead_status actually read (spec A0.2)', () => {
    // A13's "tags means leads.tag" fallback was WITHDRAWN by the owner on
    // 2026-09-05: contact tags are real rows, so `tags` reads the contact's
    // own tag set, case-insensitively. `lead_status` still reads the leads.
    // The hint is where a user learns which is which, so it is pinned.
    const [enHints, idHints] = texts.map((text) => text.segments.builder.hints);
    expect(enHints.tags).toContain('contact');
    expect(idHints.tags).toContain('kontak');
    for (const hints of [enHints, idHints]) {
      expect(hints.tags).not.toContain('lead');
      expect(hints.lead_status).toContain('lead');
    }
  });
});

describe('assignment target types (Phase 3 widening)', () => {
  it('offers and labels all six kinds the assignment enum now carries', () => {
    const kinds = ['contact', 'crm_company', 'customer_type', 'region', 'sales_channel', 'segment'];
    expect([...ASSIGNMENT_TARGET_TYPES].sort()).toEqual(kinds);
    for (const text of texts) {
      expect(Object.keys(text.priceLists.assignments.targetTypes).sort()).toEqual(kinds);
      expect(Object.keys(text.priceLists.assignments.targetSearch).sort()).toEqual(kinds);
    }
  });
});

describe('price list roundings', () => {
  it('offers and labels every rounding mode', () => {
    for (const text of texts) {
      expect(Object.keys(text.priceLists.roundings)).toEqual([...PRICE_LIST_ROUNDINGS]);
    }
  });
});
