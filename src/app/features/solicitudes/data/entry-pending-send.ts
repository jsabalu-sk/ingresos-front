import { computed, linkedSignal } from '@angular/core';
import { pendingSend } from '../models';
import { EntryReviewState } from './entry-review-state';
import { EntrySubmitState } from './entry-submit-state';
import { EntryTrayState } from './entry-tray-state';

/** Aviso al salir: hay cambios o una revisión terminada sin enviar. Empieza de nuevo al abrir otra solicitud. */
export function entryPendingSend(
  tray: EntryTrayState,
  review: EntryReviewState,
  submit: EntrySubmitState,
  trayId: () => string,
) {
  const work = linkedSignal<string, 'none' | 'changed' | 'sent'>({
    source: trayId,
    computation: () => 'none',
  });
  /** Sin todos los datos no se sabe si falta enviar. */
  const loaded = computed(
    () =>
      !!submit.progress.requirements.value() &&
      !!tray.documents.value() &&
      !!submit.people.resource.value() &&
      !!review.stages.value(),
  );
  return {
    /** Qué falta enviar (null si nada). */
    kind: computed(() =>
      loaded() && work() !== 'sent'
        ? pendingSend({
            changed: work() === 'changed',
            canSend: submit.canSubmit() || submit.canResubmit(),
            ready: submit.ready(),
            canReview: submit.decision.canDecide(),
            reviewed: submit.decision.reviewed(),
            decided: submit.decision.decided() !== null,
          })
        : null,
    ),
    /** Se cargó, corrigió o revisó algo. */
    markChanged: () => work.set('changed'),
    markSent: () => work.set('sent'),
  };
}
