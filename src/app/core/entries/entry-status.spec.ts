import { describe, expect, it } from 'vitest';
import { entryStatusView, isInReviewStatus } from './entry-status';

describe('entry-status', () => {
  it('trata SEND (backend) como en revisión', () => {
    expect(isInReviewStatus('SEND')).toBe(true);
    expect(isInReviewStatus('in_review')).toBe(true);
    expect(isInReviewStatus('PENDING')).toBe(false);
    expect(entryStatusView('SEND').label).toBe('En revisión');
  });
});
