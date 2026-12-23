import { computed, inject } from '@angular/core';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  EntryDocument,
  EntryRequirement,
  StatusView,
  documentStatusView,
  isObservedDocument,
} from '../models';
import { EntryRequirementRepository } from './entry-requirement.repository';
import { EntryTrayState } from './entry-tray-state';

/** Requisito con el documento cargado para él (si lo hay) y cómo se muestra. */
export interface RequirementRow {
  readonly requirement: EntryRequirement;
  readonly document: EntryDocument | null;
  readonly status: StatusView;
  /** Cuenta como cumplido: tiene documento y no está observado. */
  readonly done: boolean;
}

const isObserved = (doc: EntryDocument | null): boolean => isObservedDocument(doc?.estado);
const isApproved = (doc: EntryDocument | null): boolean => doc?.estado.toUpperCase() === 'APPROVED';

/** Requisitos de la solicitud cruzados con los documentos cargados y su avance (Requisitos, Personas). */
export function entryRequirementsProgress(tray: EntryTrayState) {
  const repository = inject(EntryRequirementRepository);

  const requirements = tenantResource({
    // Id (texto) y no un objeto: así no se vuelve a pedir cada vez que se recarga el detalle.
    params: () => tray.detail.value()?.trayId,
    stream: (trayId) => repository.list({ trayId }),
  });

  const rows = computed<readonly RequirementRow[]>(() => {
    const docs = tray.documents.value() ?? [];
    return (requirements.value() ?? []).map((requirement) => {
      // Si hay varios para el mismo requisito, vale el último cargado.
      const document = docs.filter((d) => d.tipo === requirement.name).at(-1) ?? null;
      const status = document
        ? documentStatusView(document.estado)
        : { label: 'Pendiente', color: 'slate' as const };
      return { requirement, document, status, done: !!document && !isObserved(document) };
    });
  });

  const required = computed(() => rows().filter((r) => r.requirement.required));
  const completed = computed(() => required().filter((r) => r.done).length);
  const observed = computed(() => rows().filter((r) => isObserved(r.document)).length);
  const approved = computed(() => required().filter((r) => isApproved(r.document)).length);

  return {
    requirements,
    rows,
    required,
    completed,
    observed,
    /** Obligatorios aprobados (vista de revisión). */
    approved,
    /** Documentos de la solicitud que no corresponden a ningún requisito configurado. */
    otherDocuments: computed(() => {
      const keys = new Set((requirements.value() ?? []).map((r) => r.name));
      return (tray.documents.value() ?? []).filter((d) => !keys.has(d.tipo));
    }),
    percent: computed(() => {
      const total = required().length;
      return total ? (completed() / total) * 100 : 100;
    }),
    allRequiredDone: computed(() => completed() === required().length),
    /** "N de M requisitos de solicitud completos". */
    summary: computed(
      () => `${completed()} de ${required().length} requisitos de solicitud completos`,
    ),
    /** Solo la primera carga: al recargar, la lista sigue visible. */
    loading: computed(
      () =>
        requirements.isLoading() ||
        (!tray.documents.value() && !tray.documents.error()),
    ),
  };
}

export type EntryRequirementsProgress = ReturnType<typeof entryRequirementsProgress>;
