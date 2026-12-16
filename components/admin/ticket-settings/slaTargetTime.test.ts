import { describe, expect, it } from 'vitest';
import { slaTargetTime } from './slaTargetTime';
import { en } from '@/lib/constants/i18n/en';
import { id } from '@/lib/constants/i18n/id';

describe('slaTargetTime', () => {
  it('shows hours, minutes, or both', () => {
    const times = [30, 60, 90, 480, 1500].map((minutes) => slaTargetTime(minutes, en.ticketSettings.sla));
    expect(times).toEqual(['30m', '1h', '1h 30m', '8h', '25h']);
  });

  it('uses the Indonesian units', () => {
    expect(slaTargetTime(90, id.ticketSettings.sla)).toBe('1 j 30 mnt');
  });
});
