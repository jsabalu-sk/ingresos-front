import { describe, expect, it } from 'vitest';
import { toDashboardSummary } from './dashboard-mappers';

describe('dashboard-mappers', () => {
  it('convierte los conteos de stack (llegan como texto)', () => {
    expect(
      toDashboardSummary({
        totalRequests: '5',
        totalRequestsPending: '2',
        totalRequestsInReview: '0',
        totalRequestsApproved: '1',
        totalRequestsObserved: '0',
      }),
    ).toEqual({ total: 5, pending: 2, inReview: 0, approved: 1, observed: 0 });
  });

  it('cuenta 0 lo que falta o no es número', () => {
    expect(toDashboardSummary({ totalRequests: 'x' })).toEqual({
      total: 0,
      pending: 0,
      inReview: 0,
      approved: 0,
      observed: 0,
    });
  });
});
