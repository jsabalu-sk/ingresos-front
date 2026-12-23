import { computed, inject } from '@angular/core';
import { isInReviewStatus } from '@core/entries';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  DocumentObservation,
  ReviewTarget,
  STAGE_BY_PROFILE,
  isClosedStatus,
  isRequestFinished,
} from '../models';
import { EntryRequestRepository } from './entry-request.repository';
import { EntryTrayState } from './entry-tray-state';

/**
 * Estado de revisión de la solicitud, siempre desde el backend: `request_status` de `entry-trays/info` y las
 * etapas de `entry-trays/cicle`. Lo comparten Requisitos, Personas, Etapas, Historial y Detalle.
 */
export function entryReviewState(tray: EntryTrayState) {
  const requests = inject(EntryRequestRepository);

  const target = computed<ReviewTarget | undefined>(() => {
    const request = tray.detail.value();
    return request ? { trayId: request.trayId, requestId: request.requestId } : undefined;
  });
  const stages = tenantResource({
    params: () => tray.detail.value()?.trayId,
    stream: (id) => requests.stages(id),
  });

  /** `request_status` del backend; vencida si pasó la vigencia sin cerrarse. */
  const estado = computed(() => {
    const request = tray.detail.value();
    const current = request?.estado ?? '';
    const expired = !!request?.fin && new Date(request.fin).getTime() < Date.now();
    return expired && !isClosedStatus(current) ? 'EXPIRED' : current;
  });
  /** Etapa del ciclo que decide el perfil de esta bandeja (null si no es revisor). */
  const myStage = computed(() => STAGE_BY_PROFILE[tray.detail.value()?.perfil ?? ''] ?? null);

  return {
    requests,
    target,
    stages,
    estado,
    myStage,
    /** Decisión de la etapa de este revisor según `entry-trays/cicle` (APPROVED | OBSERVED), si ya decidió. */
    myDecision: computed(() => {
      const stage = myStage();
      const current = stages
        .value()
        ?.find((s) => s.nombre === stage)
        ?.estado.toUpperCase();
      return current === 'APPROVED' || current === 'OBSERVED' ? current : null;
    }),
    /** Comentarios de observación: el backend aún no los devuelve (pendientes con backend 35). */
    observations: computed<readonly DocumentObservation[]>(() => []),
    closed: computed(() => isClosedStatus(estado())),
    /** Terminó para todos (no solo la etapa del revisor): ya nadie aprueba, observa ni revierte. */
    finished: computed(() => isRequestFinished(estado(), stages.value() ?? [])),
    /** Ya se envió y espera revisión. */
    inReview: computed(() => isInReviewStatus(estado())),
    observed: computed(() => estado().toUpperCase() === 'OBSERVED'),
    /** Vuelve a leer estado y etapas del backend después de enviar o decidir. */
    reload(): void {
      tray.detail.reload();
      stages.reload();
    },
  };
}

export type EntryReviewState = ReturnType<typeof entryReviewState>;
