import { describe, expect, it } from 'vitest';
import { id } from '@/lib/constants/i18n/id';
import { campaignColumns, subscriberColumns } from './detail-columns';

// A cell is called with only the row it reads.
const cellOf = (column: { Cell?: unknown }, original: unknown) =>
  (column.Cell as (props: unknown) => unknown)({ row: { original } });

describe('mailing list page columns', () => {
  it('uses the English headers by default', () => {
    expect(subscriberColumns().map((c) => c.header)).toEqual(['Email', 'Name', 'Company']);
    expect(campaignColumns().map((c) => c.header)).toEqual([
      'Subject',
      'Sent',
      'Delivered',
      'Opened',
      'Open Rate',
    ]);
  });

  it('uses the Indonesian headers when given', () => {
    const labels = id.emailLists.detail;
    expect(subscriberColumns(labels.subscriberColumns).map((c) => c.header)).toEqual([
      'Email',
      'Nama',
      'Perusahaan',
    ]);
    expect(campaignColumns(labels.campaignColumns, 'id').map((c) => c.header)).toEqual([
      'Subjek',
      'Dikirim',
      'Terkirim',
      'Dibuka',
      'Tingkat Dibuka',
    ]);
  });

  it('writes counts and the open rate the way the language does', () => {
    const row = { stats: { delivered: 1200, opened: 400 } };
    const [, , delivered, , rateEn] = campaignColumns();
    expect(cellOf(delivered, row)).toBe('1,200');
    expect(cellOf(rateEn, row)).toBe('33.3%');

    const [, , deliveredId, , rateId] = campaignColumns(id.emailLists.detail.campaignColumns, 'id');
    expect(cellOf(deliveredId, row)).toBe('1.200');
    expect(cellOf(rateId, row)).toBe('33,3%');
  });

  it('shows a dash, not 0%, when nothing was delivered', () => {
    const rate = campaignColumns()[4];
    expect(cellOf(rate, { stats: { delivered: 0, opened: 0 } })).toBe('—');
  });
});
