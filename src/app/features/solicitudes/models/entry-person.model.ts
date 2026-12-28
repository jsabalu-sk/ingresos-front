import { Id } from '@core/models';
import { Person } from '@core/people';
import { StatusView } from '@core/entries';
import { isInductionRequirement } from '@core/entry-types/person-requirements';
import { documentStatusView, isObservedDocument } from './entry-document.model';
import { reviewsPersonRequirement } from './entry-review.model';

/** Requisito que debe cumplir una persona (`evaluations` de GET /entry-customers). */
export interface PersonRequirement {
  /** `entry_customer_evaluation_id`: lo usan `response-evaluation` y `evaluate`. */
  readonly id: Id;
  /** `type_evaluation` (ej. CAMO). */
  readonly tipo: string;
  /** `type_response`: FILE pide un archivo; NONE no pide nada al solicitante. */
  readonly respuesta: string;
  /** Lo entregado (`response`, clave del archivo); vacío mientras está pendiente. */
  readonly valor: string;
  /** `is_send`: la respuesta ya se envió. */
  readonly enviado: boolean;
  /** Nombre del archivo cargado, si se conoce. */
  readonly archivo?: string | null;
  readonly estado: string;
  readonly comentario: string | null;
}

/** Persona registrada en la solicitud (GET /entry-customers/{entry_tray_id}). */
export interface EntryPerson {
  /** `entry_customer_id`. */
  readonly id: Id;
  readonly persona: Person;
  readonly requisitos: readonly PersonRequirement[];
  /** Deshabilitada por el Gestor: sigue en la lista, pero no ingresa ni cuenta para el avance. */
  readonly deshabilitada: boolean;
}

/** Persona a registrar en la solicitud (POST /entry-customers). */
export interface NewEntryPerson {
  readonly trayId: Id;
  readonly persona: Person;
}

/** Avance de los requisitos de una persona: cargados (sin observar) y aprobados. */
export function personProgress(
  person: EntryPerson,
  /** Perfil revisor: solo cuentan los requisitos que revisa (p. ej. Salud ocupacional → CAMO). */
  reviewer?: string,
): {
  readonly done: number;
  readonly approved: number;
  readonly observed: number;
  readonly total: number;
  readonly status: StatusView;
} {
  const requisitos = reviewer
    ? person.requisitos.filter((r) => reviewsPersonRequirement(reviewer, r.tipo))
    : person.requisitos;
  const total = requisitos.length;
  const observed = requisitos.filter((r) => isObservedDocument(r.estado)).length;
  const done = requisitos.filter(
    (r) => (r.valor || !needsFile(r)) && !isObservedDocument(r.estado),
  ).length;
  const approved = requisitos.filter((r) => r.estado.toUpperCase() === 'APPROVED').length;
  const status: StatusView =
    total === 0
      ? { label: 'Sin requisitos', color: 'slate' }
      : observed
        ? { label: 'Observado', color: 'danger' }
        : approved === total
          ? { label: 'Aprobado', color: 'success' }
          : done === total
            ? { label: 'Cargado', color: 'success' }
            : { label: 'Pendiente', color: 'slate' };
  return { done, approved, observed, total, status };
}

/** Requisitos que el solicitante aún debe completar (archivo sin cargar) o subsanar (observados, también el SEGURO). La inducción no depende de él. */
export function pendingRequirements(person: EntryPerson): number {
  return person.requisitos.filter(
    (r) =>
      !isInductionRequirement(r.tipo) &&
      (isObservedDocument(r.estado) || (needsFile(r) && !r.valor)),
  ).length;
}

/** Requisito SEGURO: el Gestor verifica que la persona figure en el SCTR de la solicitud. */
export function isInsurance(requirement: PersonRequirement): boolean {
  return requirement.tipo.toUpperCase() === 'SEGURO';
}

/** El Gestor observó su SEGURO: el solicitante lo subsana editando sus datos (el CAMO, reemplazando el archivo). */
export function hasObservedInsurance(person: EntryPerson): boolean {
  return person.requisitos.some((r) => isInsurance(r) && isObservedDocument(r.estado));
}

/** El requisito se cumple subiendo un archivo (`type_response` FILE). */
export function needsFile(requirement: PersonRequirement): boolean {
  return requirement.respuesta.toUpperCase() === 'FILE';
}

/** Estado de un requisito de persona → etiqueta y color (mismos estados que un documento). */
export function personRequirementStatus(requirement: PersonRequirement): StatusView {
  if (!requirement.valor && needsFile(requirement) && !isObservedDocument(requirement.estado)) {
    return { label: 'Pendiente', color: 'slate' };
  }
  return documentStatusView(
    requirement.valor && requirement.estado === 'pending' ? 'UPLOADED' : requirement.estado,
  );
}
