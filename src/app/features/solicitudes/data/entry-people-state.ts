import { computed, inject } from '@angular/core';
import { tenantResource } from '@core/tenant/tenant-resource';
import { pendingRequirements, personProgress, personRequirementInCycle } from '../models';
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
  // Las deshabilitadas siguen en la lista, pero no ingresan: no cuentan para el avance ni la aprobación.
  const active = computed(() => people().filter((p) => !p.deshabilitada));
  const progress = computed(() => active().map((p) => personProgress(p)));

  return {
    resource,
    /** Todas, incluidas las deshabilitadas (para mostrarlas). */
    people,
    /** Solo las habilitadas. */
    active,
    count: computed(() => people().length),
    disabledCount: computed(() => people().length - active().length),
    /** Hay al menos una persona habilitada y ninguna tiene archivos por cargar ni observaciones. */
    allLoaded: computed(() => active().length > 0 && active().every((p) => pendingRequirements(p) === 0)),
    /** "N de M requisitos de personas completos" (suma de los requisitos de todas las personas). */
    summary: computed(() => {
      const done = progress().reduce((sum, p) => sum + p.done, 0);
      const total = progress().reduce((sum, p) => sum + p.total, 0);
      return `${done} de ${total} ${total === 1 ? 'requisito de personas completo' : 'requisitos de personas completos'}`;
    }),
    /** Requisitos de personas observados. */
    observed: computed(() => progress().reduce((sum, p) => sum + p.observed, 0)),
    /** Personas con algún requisito observado. */
    observedPeople: computed(() => progress().filter((p) => p.observed > 0).length),
    /** Todos los requisitos de personas aprobados. */
    allApproved: computed(() => progress().every((p) => p.approved === p.total)),
  };
}

export type EntryPeopleState = ReturnType<typeof entryPeopleState>;
