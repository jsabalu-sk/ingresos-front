import { Id } from '@core/models';
import { StatusView, StatusViewMap, statusViewFrom } from '@core/entries';

/** Documento cargado en la solicitud (GET /entry-documents/{entry_tray_id}); el estado depende del perfil. */
export interface EntryDocument {
  readonly id: Id;
  readonly categoria: string;
  readonly tipo: string;
  /** Estado para este perfil (ej. uploaded, pending). */
  readonly estado: string;
  readonly archivo: string | null;
  /** Clave del archivo para GET /files/download/{url_storage}. */
  readonly storageKey: string | null;
  /** `is_send`: el documento ya se envió a revisión (el revisor puede evaluarlo). */
  readonly enviado: boolean;
}

/** Estados de documento del backend → etiqueta y color. */
export const DOCUMENT_STATUS_VIEW: StatusViewMap = {
  UPLOADED: { label: 'Cargado', color: 'success' },
  PENDING: { label: 'Pendiente de revisión', color: 'slate' },
  APPROVED: { label: 'Aprobado', color: 'success' },
  OBSERVED: { label: 'Observado', color: 'danger' },
  // Observar = REJECTED; Revertir (REVERT) deshace la revisión y el documento vuelve a quedar por revisar.
  REJECTED: { label: 'Observado', color: 'danger' },
  REVERT: { label: 'Cargado', color: 'success' },
  REVERTED: { label: 'Cargado', color: 'success' },
};

/**
 * `evaluation_result` de `entry-documents/evaluate` y `entry-customers/evaluate` (APPROVED | REVERT | REJECTED):
 * aprobar, observar (REJECTED) y revertir la revisión (REVERT).
 */
export const DOCUMENT_EVALUATION = {
  APPROVE: 'APPROVED',
  OBSERVE: 'REJECTED',
  REVERT: 'REVERT',
} as const;

export type DocumentEvaluation = (typeof DOCUMENT_EVALUATION)[keyof typeof DOCUMENT_EVALUATION];

/** Indica si el documento quedó observado (debe corregirse). */
export function isObservedDocument(estado: string | undefined): boolean {
  return ['OBSERVED', 'REJECTED'].includes((estado ?? '').toUpperCase());
}

/** Ya revisado (aprobado u observado): solo se puede revertir. */
export function isReviewedDocument(estado: string | undefined): boolean {
  return (estado ?? '').toUpperCase() === 'APPROVED' || isObservedDocument(estado);
}

/** Hay algo enviado sin revisar: tras observar, significa que el solicitante ya reenvió sus correcciones. */
export function hasSentToReview(
  items: readonly { readonly estado: string; readonly enviado: boolean }[],
): boolean {
  return items.some((item) => item.enviado && !isReviewedDocument(item.estado));
}

/** Cuántos estados faltan revisar y cuántos quedaron observados (documentos y requisitos de persona). */
export function reviewSummary(estados: readonly (string | undefined)[]): {
  readonly pending: number;
  readonly observed: number;
} {
  return {
    pending: estados.filter((e) => !isReviewedDocument(e)).length,
    observed: estados.filter(isObservedDocument).length,
  };
}

/** Etiqueta y color del estado de un documento. */
export function documentStatusView(estado: string): StatusView {
  return statusViewFrom(DOCUMENT_STATUS_VIEW, estado);
}

/** Estado de un requisito según sus documentos: con uno, el suyo; con varios, un resumen ("1 de 3 observado"). */
export function documentsStatusView(estados: readonly string[]): StatusView {
  const total = estados.length;
  if (!total) return { label: 'Pendiente', color: 'slate' };
  if (total === 1) return documentStatusView(estados[0]);
  const observed = estados.filter(isObservedDocument).length;
  if (observed) {
    return {
      label: `${observed} de ${total} ${observed === 1 ? 'observado' : 'observados'}`,
      color: 'danger',
    };
  }
  const approved = estados.filter((e) => e.toUpperCase() === 'APPROVED').length;
  if (approved === total) return { label: `${total} aprobados`, color: 'success' };
  return approved
    ? { label: `${approved} de ${total} ${approved === 1 ? 'aprobado' : 'aprobados'}`, color: 'info' }
    : { label: `${total} cargados`, color: 'success' };
}

/** Documento a registrar en la solicitud (POST /entry-documents). */
export interface NewEntryDocument {
  readonly trayId: Id;
  readonly category: string;
  readonly typeDocument: string;
  readonly fileId: Id;
}
