import { isObservedDocument, isReviewedDocument } from './entry-document.model';
import { requestOutcome } from './entry-review.model';

describe('requestOutcome', () => {
  it('sin resultado mientras está por completar', () => {
    expect(requestOutcome('PENDING', 0)).toBeNull();
  });

  it('observada con algo pendiente de corregir, corregida si ya no queda nada', () => {
    expect(requestOutcome('OBSERVED', 1)?.title).toBe('Observada');
    expect(requestOutcome('OBSERVED', 0)?.canResubmit).toBe(true);
  });

  it('reconoce los estados de documento observado', () => {
    expect(isObservedDocument('rejected')).toBe(true);
    // REVERT deshace la revisión: vuelve a quedar por revisar, no observado.
    expect(isObservedDocument('revert')).toBe(false);
    expect(isReviewedDocument('approved')).toBe(true);
    expect(isReviewedDocument('uploaded')).toBe(false);
    expect(isObservedDocument('approved')).toBe(false);
  });
});
