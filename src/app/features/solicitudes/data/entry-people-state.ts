import { computed, inject } from '@angular/core';
import { tenantResource } from '@core/tenant/tenant-resource';
import { personProgress, personRequirementInCycle } from '../models/entry-request.model';
import { EntryRequestRepository } from './entry-request.repository';

/**
 * Personas de la solicitud con sus requisitos vigentes y su avance (Personas, Requisitos, Detalle).
 * `stages`: nombres de las etapas del ciclo; se quitan los requisitos cuya etapa revisora no participa.
 */
export function entryPeopleState(
  trayId: () => string | undefined,
  stages: () => readonly string[] | undefined,
) {
  const repository = inject(EntryRequestRepository);
  const resource = tenantResource({ params: trayId, stream: (id) => repository.people(id) });
  const people = computed(() =>
    (resource.value() ?? []).map((person) => ({
      ...person,
      requisitos: person.requisitos.filter((r) => personRequirementInCycle(r.tipo, stages())),
    })),
  );
  const progress = computed(() => people().map((p) => personProgress(p)));

  return {
    resource,
    people,
    count: computed(() => people().length),
    /** Hay al menos una persona y todas cargaron sus requisitos. */
    allLoaded: computed(() => people().length > 0 && progress().every((p) => p.done === p.total)),
    /** "N de M requisitos de personas completos" (suma de los requisitos de todas las personas). */
    summary: computed(() => {
      const done = progress().reduce((sum, p) => sum + p.done, 0);
      const total = progress().reduce((sum, p) => sum + p.total, 0);
      return `${done} de ${total} ${total === 1 ? 'requisito de personas completo' : 'requisitos de personas completos'}`;
    }),
    /** Todos los requisitos de personas aprobados. */
    allApproved: computed(() => progress().every((p) => p.approved === p.total)),
  };
}

export type EntryPeopleState = ReturnType<typeof entryPeopleState>;
