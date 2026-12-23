import { computed } from '@angular/core';
import {
  hasSentToReview,
  isReviewedDocument,
  reviewSummary,
  reviewsDocument,
  reviewsPersonRequirement,
} from '../models';
import { EntryPeopleState } from './entry-people-state';
import { EntryRequirementsProgress } from './entry-requirements-progress';
import { EntryReviewState } from './entry-review-state';
import { EntryTrayState } from './entry-tray-state';

/** "Enviar" del revisor: cuándo puede decidir y si ya revisó (aprobó u observó) lo que le toca. */
export function entryDecisionState(
  tray: EntryTrayState,
  review: EntryReviewState,
  progress: EntryRequirementsProgress,
  people: EntryPeopleState,
) {
  const profile = computed(() => tray.detail.value()?.perfil ?? '');
  /** Lo que revisa este perfil: documentos y requisitos de persona. */
  const scope = computed(() => {
    // Documentos de este perfil (SCTR → Gestor; el resto → SMA); un opcional sin revisar no impide enviar.
    const documents = progress
      .rows()
      .filter((r) => reviewsDocument(profile(), r.document?.categoria || r.requirement.category))
      .filter((r) => r.requirement.required || isReviewedDocument(r.document?.estado))
      .map((r) => ({ estado: r.document?.estado ?? '', enviado: !!r.document?.enviado }));
    const requirements = people
      .active()
      .flatMap((p) => p.requisitos)
      .filter((r) => reviewsPersonRequirement(profile(), r.tipo));
    return [...documents, ...requirements];
  });
  const summary = computed(() => reviewSummary(scope().map((item) => item.estado)));
  /**
   * Decisión vigente de la etapa; null si toca volver a revisar: el revisor cambió su aprobación, o ya hay correcciones
   * enviadas aunque el backend deje la etapa OBSERVED (pendientes con backend 71).
   */
  const decided = computed(() => {
    const decision = review.myDecision() ?? (review.observed() ? 'OBSERVED' : null);
    if (decision === 'APPROVED') {
      return summary().pending || summary().observed ? null : decision;
    }
    return decision === 'OBSERVED' && hasSentToReview(scope()) ? null : decision;
  });
  return {
    decided,
    /** Puede enviar su revisión mientras la solicitud no termine; con su etapa ya aprobada y sin cambios, no hace falta. */
    canDecide: computed(() => tray.isApprover() && !review.finished() && decided() !== 'APPROVED'),
    /** Todo lo que revisa este perfil está aprobado u observado. */
    ready: computed(() => summary().pending === 0),
    /** Hay algo observado: al enviar, la solicitud vuelve al solicitante para corregir. */
    hasObserved: computed(() => summary().observed > 0),
  };
}

export type EntryDecisionState = ReturnType<typeof entryDecisionState>;
