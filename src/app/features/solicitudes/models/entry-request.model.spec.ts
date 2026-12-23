import {
  isObservedDocument,
  isReviewedDocument,
  hasSentToReview,
  reviewSummary,
} from './entry-document.model';
import { isRequestFinished, requestOutcome } from './entry-review.model';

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

describe('reviewSummary', () => {
  it('lo observado cuenta como revisado: el revisor puede enviar', () => {
    expect(reviewSummary(['approved', 'rejected', 'observed'])).toEqual({
      pending: 0,
      observed: 2,
    });
  });

  it('lo cargado, revertido o sin documento sigue por revisar', () => {
    expect(reviewSummary(['approved', 'uploaded', 'revert', undefined])).toEqual({
      pending: 3,
      observed: 0,
    });
  });
});

describe('hasSentToReview', () => {
  it('detecta correcciones reenviadas, no las que aún no se envían', () => {
    expect(hasSentToReview([{ estado: 'pending', enviado: true }])).toBe(true);
    expect(hasSentToReview([{ estado: 'uploaded', enviado: false }])).toBe(false);
    expect(hasSentToReview([{ estado: 'observed', enviado: true }])).toBe(false);
  });
});

describe('isRequestFinished', () => {
  const stage = (estado: string) => ({ nombre: 'X', estado, responsable: null });

  it('con su etapa aprobada, el revisor sigue hasta que aprueben todas', () => {
    expect(isRequestFinished('APPROVED', [stage('APPROVED'), stage('PENDING')])).toBe(false);
    expect(isRequestFinished('APPROVED', [stage('APPROVED'), stage('APPROVED')])).toBe(true);
  });

  it('observada sigue abierta; rechazada o vencida, no', () => {
    expect(isRequestFinished('OBSERVED', [stage('OBSERVED')])).toBe(false);
    expect(isRequestFinished('REJECTED', [stage('PENDING')])).toBe(true);
  });
});
