import { computed, inject } from '@angular/core';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  EntryDocument,
  EntryRequirement,
  StatusView,
  documentsStatusView,
  isObservedDocument,
} from '../models';
import { EntryRequirementRepository } from './entry-requirement.repository';
import { EntryTrayState } from './entry-tray-state';

/** Requisito con los documentos cargados para él (puede tener varios) y cómo se muestra. */
export interface RequirementRow {
  readonly requirement: EntryRequirement;
  readonly documents: readonly EntryDocument[];
  readonly status: StatusView;
  /** Cuenta como cumplido: tiene documentos y ninguno está observado. */
  readonly done: boolean;
}

const isObserved = (doc: EntryDocument): boolean => isObservedDocument(doc.estado);

/** Todos sus documentos están aprobados. */
export const isApprovedRow = ({ documents }: RequirementRow): boolean =>
  documents.length > 0 && documents.every((d) => d.estado.toUpperCase() === 'APPROVED');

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
      const documents = docs.filter((d) => d.tipo === requirement.name);
      const status = documentsStatusView(documents.map((d) => d.estado));
      return {
        requirement,
        documents,
        status,
        done: documents.length > 0 && !documents.some(isObserved),
      };
    });
  });

  const required = computed(() => rows().filter((r) => r.requirement.required));
  const completed = computed(() => required().filter((r) => r.done).length);
  const otherDocuments = computed(() => {
    const configured = requirements.value();
    if (!configured) return [];
    const keys = new Set(configured.map((r) => r.name));
    return (tray.documents.value() ?? []).filter((d) => !keys.has(d.tipo));
  });
  // También cuenta lo observado cuyo requisito ya no está configurado: igual se debe corregir.
  const observed = computed(
    () =>
      rows().flatMap((r) => r.documents).filter(isObserved).length +
      otherDocuments().filter(isObserved).length,
  );
  const approved = computed(() => required().filter(isApprovedRow).length);

  return {
    requirements,
    rows,
    required,
    completed,
    observed,
    /** Obligatorios aprobados (vista de revisión). */
    approved,
    /** Documentos de la solicitud que no corresponden a ningún requisito configurado. */
    otherDocuments,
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
