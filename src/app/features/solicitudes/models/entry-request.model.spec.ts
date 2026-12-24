import {
  documentsStatusView,
  isObservedDocument,
  isReviewedDocument,
  hasSentToReview,
  reviewSummary,
} from './entry-document.model';
import { isRequestFinished, pendingSend, requestOutcome } from './entry-review.model';

describe('requestOutcome', () => {
  it('sin resultado mientras está por completar', () => {
    expect(requestOutcome('PENDING', 0)).toBeNull();
  });

  it('observada con algo pendiente de corregir, corregida si ya no queda nada', () => {
    expect(requestOutcome('OBSERVED', 1)?.title).toBe('Observada');
    expect(requestOutcome('OBSERVED', 0)?.canResubmit).toBe(true);
  });

  it('dice cuántos documentos y personas tienen observaciones', () => {
    expect(requestOutcome('OBSERVED', 1, 2)?.message).toContain('1 documento y 2 personas');
    expect(requestOutcome('OBSERVED', 0, 1)?.message).toContain('Hay 1 persona con');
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

describe('pendingSend', () => {
  const base = {
    changed: false,
    canSend: false,
    ready: false,
    canReview: false,
    reviewed: false,
    decided: false,
  };

  it('solicitante: avisa si está completa o si cambió algo; solo mirar no avisa', () => {
    expect(pendingSend({ ...base, canSend: true, ready: true })).toBe('request');
    expect(pendingSend({ ...base, canSend: true, changed: true })).toBe('incomplete');
    expect(pendingSend({ ...base, canSend: true })).toBeNull();
  });

  it('revisor: avisa al terminar de revisar, no distinto a medias, y no si ya envió', () => {
    const review = { ...base, canReview: true };
    expect(pendingSend({ ...review, reviewed: true })).toBe('review');
    expect(pendingSend({ ...review, changed: true })).toBe('partialReview');
    expect(pendingSend(review)).toBeNull();
    expect(pendingSend({ ...review, reviewed: true, decided: true })).toBeNull();
    expect(pendingSend({ ...review, reviewed: true, decided: true, changed: true })).toBe('review');
  });

  it('sin poder enviar no avisa', () => {
    expect(pendingSend({ ...base, ready: true, reviewed: true, changed: true })).toBeNull();
  });
});

describe('documentsStatusView', () => {
  const label = (...estados: string[]) => documentsStatusView(estados).label;

  it('sin documentos o con uno, el estado de siempre', () => {
    expect(label()).toBe('Pendiente');
    expect(label('approved')).toBe('Aprobado');
  });

  it('con varios, resume: primero lo observado', () => {
    expect(label('uploaded', 'uploaded')).toBe('2 cargados');
    expect(label('approved', 'uploaded')).toBe('1 de 2 aprobado');
    expect(label('approved', 'approved')).toBe('2 aprobados');
    expect(label('approved', 'rejected', 'uploaded')).toBe('1 de 3 observado');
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
