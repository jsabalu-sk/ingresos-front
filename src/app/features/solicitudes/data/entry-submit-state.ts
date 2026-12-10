import { computed } from '@angular/core';
import { entryDecisionState } from './entry-decision-state';
import { entryPeopleState } from './entry-people-state';
import { entryRequirementsProgress } from './entry-requirements-progress';
import { EntryReviewState } from './entry-review-state';
import { EntryTrayState } from './entry-tray-state';

/**
 * Acciones de la cabecera (Personas, Etapas, Historial): "Enviar a revisión" del solicitante y la decisión del revisor.
 * Las observadas se reenvían desde Requisitos.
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
    /** Requisitos obligatorios y requisitos de todas las personas cargados. */
    ready: computed(() => progress.allRequiredDone() && people.allLoaded()),
    /** Aprobar / Observar solicitud del revisor. */
    decision: entryDecisionState(tray, review, progress, people),
  };
}
