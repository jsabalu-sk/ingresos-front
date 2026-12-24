import { computed } from '@angular/core';
import { entryDecisionState } from './entry-decision-state';
import { entryPeopleState } from './entry-people-state';
import { entryRequirementsProgress } from './entry-requirements-progress';
import { EntryReviewState } from './entry-review-state';
import { EntryTrayState } from './entry-tray-state';

/**
 * Acciones de la cabecera (Personas, Etapas, Historial): "Enviar a revisión" del solicitante y la decisión del revisor.
 * Una observada se reenvía con el mismo botón.
 */
export function entrySubmitState(
  tray: EntryTrayState,
  review: EntryReviewState,
  trayId: () => string | undefined,
) {
  const progress = entryRequirementsProgress(tray);
  const people = entryPeopleState(trayId, () => review.stages.value()?.map((s) => s.nombre));
  return {
    progress,
    people,
    canSubmit: computed(
      () => tray.canUpload() && !review.inReview() && !review.closed() && !review.observed(),
    ),
    /** Observada por un revisor: el solicitante corrige y reenvía. */
    canResubmit: computed(() => tray.canUpload() && review.observed() && !review.closed()),
    /** Listo para enviar o reenviar: obligatorios y personas completos, y nada observado (ni opcional). */
    ready: computed(
      () => progress.allRequiredDone() && progress.observed() === 0 && people.allLoaded(),
    ),
    /** Aprobar / Observar solicitud del revisor. */
    decision: entryDecisionState(tray, review, progress, people),
  };
}

export type EntrySubmitState = ReturnType<typeof entrySubmitState>;
