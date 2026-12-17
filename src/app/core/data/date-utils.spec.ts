import { describe, expect, it } from 'vitest';
import { localToday, nextDay, toIsoDate } from './date-utils';

describe('date-utils', () => {
  it('localToday usa la fecha local en yyyy-MM-dd', () => {
    expect(localToday(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });

  it('nextDay pasa de mes y de año', () => {
    expect(nextDay('2026-12-31')).toBe('2027-01-01');
    expect(nextDay('2026-02-28T10:00:00.000Z')).toBe('2026-03-01');
  });

  it('toIsoDate deja la fecha a medianoche UTC', () => {
    expect(toIsoDate('2026-12-17')).toBe('2026-12-17T00:00:00.000Z');
  });
});
