import { computed } from '@angular/core';
import { reviewsDocument, reviewsPersonRequirement } from '../models/entry-request.model';
import { EntryPeopleState } from './entry-people-state';
import { EntryRequirementsProgress } from './entry-requirements-progress';
import { EntryReviewState } from './entry-review-state';
import { EntryTrayState } from './entry-tray-state';

/** "Enviar" del revisor: cuándo puede decidir y si ya aprobó lo que le toca revisar. */
export function entryDecisionState(
  tray: EntryTrayState,
  review: EntryReviewState,
  progress: EntryRequirementsProgress,
  people: EntryPeopleState,
) {
  const profile = computed(() => tray.detail.value()?.perfil ?? '');
  return {
    /** Revisor con la solicitud abierta (no cerrada) y su etapa aún sin decidir: puede enviar su revisión. */
    canDecide: computed(() => tray.isApprover() && !review.closed() && !review.myDecision()),
    /** Aprobado todo lo que revisa este perfil (documentos y sus requisitos de persona). */
    ready: computed(() => {
      // Solo los documentos obligatorios que revisa este perfil (SCTR → Gestor; el resto → SMA).
      const docsApproved = progress
        .required()
        .filter((r) => reviewsDocument(profile(), r.document?.categoria || r.requirement.category))
        .every((r) => r.document?.estado.toUpperCase() === 'APPROVED');
      const peopleApproved = people
        .active()
        .every((p) =>
          p.requisitos
            .filter((r) => reviewsPersonRequirement(profile(), r.tipo))
            .every((r) => r.estado.toUpperCase() === 'APPROVED'),
        );
      return docsApproved && peopleApproved;
    }),
  };
}

export type EntryDecisionState = ReturnType<typeof entryDecisionState>;
