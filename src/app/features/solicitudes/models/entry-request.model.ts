import { TRAY_PROFILE, TrayProfile } from '@core/config/profiles';
import { Id, IsoDateString } from '@core/models';
import { DocumentTypeRule, Person } from '@core/people';
import { StatusColor, StatusView, StatusViewMap, statusViewFrom } from '@core/entries';
import { DOCUMENT_CATEGORY } from '@core/entry-types/entry-type.model';

export type { StatusColor, StatusView } from '@core/entries';
export { ENTRY_STATUS_VIEW, entryStatusView } from '@core/entries';
export type {
  EntryRequirement,
  EntrySection,
  EntryTypeConfig,
  SectionRule,
} from '@core/entry-types/entry-type.model';
export { DOCUMENT_CATEGORY, MOTIVE_OTHER } from '@core/entry-types/entry-type.model';

/** Tipos de documento del proveedor con su formato. */
export const PROVIDER_DOCUMENT_TYPES: readonly DocumentTypeRule[] = [
  {
    value: 'RUC',
    label: 'RUC',
    pattern: /^\d{11}$/,
    hint: '11 dígitos',
    maxLength: 11,
    numeric: true,
  },
  {
    value: 'DNI',
    label: 'DNI',
    pattern: /^\d{8}$/,
    hint: '8 dígitos',
    maxLength: 8,
    numeric: true,
  },
  {
    value: 'CE',
    label: 'Carnet de extranjería',
    pattern: /^[A-Za-z0-9]{9,12}$/,
    hint: '9 a 12 letras o dígitos',
    maxLength: 12,
    numeric: false,
  },
];

export const CURRENCIES = ['PEN', 'USD'] as const;

export type { Location, Organization } from '@core/locations';

export interface Responsible {
  readonly id: Id;
  readonly nombre: string;
  readonly email: string;
}

export interface EntryProvider {
  readonly nombre: string;
  readonly tipoDocumento: string;
  readonly numeroDocumento: string;
}

export interface EntryOrder {
  readonly numero: string;
  readonly descripcion: string;
  readonly moneda: string;
  readonly monto: number;
  readonly contrato: string;
}

export interface EntryMotive {
  readonly descripcion: string;
  readonly detalle: string;
}

export interface NewEntryRequest {
  readonly tipo: string;
  readonly sedeId: Id;
  readonly inicio: IsoDateString;
  readonly fin: IsoDateString;
  readonly responsableId: Id;
  readonly proveedor?: EntryProvider;
  readonly pedido?: EntryOrder;
  readonly motivo?: EntryMotive;
}

/** Respuesta de la creación: el backend devuelve el id de la solicitud y su número (no el id de bandeja). */
export interface CreatedEntryRequest {
  readonly id: Id;
  readonly numero: string;
  /** Id de bandeja para abrir el detalle; hoy el backend no lo envía. */
  readonly trayId?: Id;
}

/** Fila de la bandeja (GET /entry-trays/list). Los campos que el backend no envía quedan en null. */
export interface EntryTray {
  /** entry_tray_id: cada perfil tiene su propio id de bandeja para la misma solicitud. */
  readonly id: Id;
  readonly numero: string;
  readonly tipo: string;
  readonly sede: string | null;
  readonly proveedor: string | null;
  readonly responsable: string | null;
  readonly pedido: string | null;
  readonly inicio: IsoDateString | null;
  readonly fin: IsoDateString | null;
  /** Estado tal como lo envía el backend (ej. PENDING). */
  readonly estado: string;
}

/** Página y filtros de una lista de solicitudes. */
export interface EntryListQuery {
  readonly page: number;
  readonly limit: number;
  readonly orderNumber?: string;
  readonly providerDocument?: string;
}

/** Lista de la bandeja de un perfil. */
export interface EntryTrayQuery extends EntryListQuery {
  readonly profile: string;
}

/** Qué puede hacer el perfil en su bandeja (`tray_type`): ver, cargar documentos o aprobar. */
export type TrayType = 'viewer' | 'uploader' | 'approver';

/** Detalle de una solicitud vista desde una bandeja (GET /entry-trays/info). */
export interface EntryRequestDetail {
  readonly trayId: Id;
  readonly requestId: Id;
  readonly numero: string;
  readonly tipo: string;
  readonly estado: string;
  /** Perfil dueño de la bandeja (`tray_profile`). */
  readonly perfil: string;
  readonly trayType: TrayType | string;
  /** Ubicación completa tal como llega ("Sociedad - Sede"). */
  readonly ubicacion: string | null;
  readonly sociedad: string | null;
  readonly sede: string | null;
  readonly responsable: string | null;
  readonly inicio: IsoDateString | null;
  readonly fin: IsoDateString | null;
  readonly solicitada: IsoDateString | null;
  readonly proveedor: EntryProvider | null;
  readonly pedido: EntryOrder | null;
  readonly motivo: EntryMotive | null;
}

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

/** Resultado de revisar un documento (POST /entry-documents/evaluate): aprobar u observar (devolver). */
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

/** Etiqueta y color del estado de un documento. */
export function documentStatusView(estado: string): StatusView {
  return statusViewFrom(DOCUMENT_STATUS_VIEW, estado);
}

/** Requisito documental que pide un tipo de ingreso (configuración de la empresa). */
/** Documento a registrar en la solicitud (POST /entry-documents). */
export interface NewEntryDocument {
  readonly trayId: Id;
  readonly category: string;
  readonly typeDocument: string;
  readonly fileId: Id;
}

/** Reglas al cargar un requisito: se acepta cualquier tipo de archivo (`accept` vacío) hasta el tamaño máximo. */
export const DOCUMENT_UPLOAD_RULES = {
  accept: '',
  maxBytes: 50 * 1024 * 1024,
} as const;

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

/** Etapa del ciclo de aprobación (GET /entry-trays/cicle): un perfil, su responsable y su estado. */
export interface EntryStage {
  /** Nombre del perfil o área (ej. SMA, Gestor Ingresos). */
  readonly nombre: string;
  readonly estado: string;
  readonly responsable: string | null;
}

/** Estados de una etapa → etiqueta y color. Solo PENDING está confirmado. */
export const STAGE_STATUS_VIEW: StatusViewMap = {
  PENDING: { label: 'Pendiente', color: 'slate' },
  IN_REVIEW: { label: 'En curso', color: 'info' },
  SEND: { label: 'En curso', color: 'info' },
  IN_PROGRESS: { label: 'En curso', color: 'info' },
  APPROVED: { label: 'Completado', color: 'success' },
  COMPLETED: { label: 'Completado', color: 'success' },
  OBSERVED: { label: 'Observado', color: 'danger' },
  REJECTED: { label: 'Rechazado', color: 'danger' },
};

/** Etiqueta y color del estado de una etapa. */
export function stageStatusView(estado: string): StatusView {
  return statusViewFrom(STAGE_STATUS_VIEW, estado);
}

/** Evento del historial de la solicitud: quién hizo qué, cuándo y su comentario. */
export interface EntryHistoryEvent {
  /** Acción en texto (ej. "Solicitud creada", "Documento cargado"). */
  readonly accion: string;
  readonly usuario: string | null;
  readonly fecha: IsoDateString | null;
  /** Detalle o comentario del evento, si existe. */
  readonly comentario: string | null;
}

/** Solicitud sobre la que se envía o se decide (el backend usa la bandeja; lo simulado, la solicitud). */
export interface ReviewTarget {
  readonly trayId: Id;
  readonly requestId: Id;
}

/** Observación que dejó un revisor sobre un documento (o sobre la solicitud si no hay documento). */
export interface DocumentObservation {
  readonly documentId: Id | null;
  readonly comentario: string;
  readonly usuario: string | null;
  readonly fecha: IsoDateString | null;
}

/** Datos de revisión que aún no da el backend: estado, etapas y comentarios. */
/** Etapa del ciclo (`entry-trays/cicle`) que aprueba cada perfil de bandeja. Provisional: confirmar con backend. */
export const STAGE_BY_PROFILE: Readonly<Record<string, string>> = {
  [TRAY_PROFILE.PROFILE_SMA]: 'SMA',
  [TRAY_PROFILE.PROFILE_GESTOR]: 'Gestor Ingresos',
  [TRAY_PROFILE.PROFILE_SALUD]: 'Salud Ocupacional',
};

/** Nombre legible de los requisitos de persona (`type_evaluation`). */
export const PERSON_REQUIREMENT_LABELS: Readonly<Record<string, string>> = {
  CAMO: 'Certificado de aptitud médica ocupacional (CAMO)',
};

/**
 * `category` de un documento (POST /entry-documents): decide a qué bandeja revisora llega y quién lo revisa.
 * SCTR y Seguro Vida Ley → GESTOR; Plan de trabajo, IPERC, Procedimiento y el resto → SMA.
 */
/** Perfil que revisa cada categoría de documento; una categoría sin dueño la revisa SMA. */
export const CATEGORY_REVIEWER: Readonly<Record<string, TrayProfile>> = {
  [DOCUMENT_CATEGORY.SMA]: TRAY_PROFILE.PROFILE_SMA,
  [DOCUMENT_CATEGORY.GESTOR]: TRAY_PROFILE.PROFILE_GESTOR,
};
export const DEFAULT_DOCUMENT_REVIEWER: TrayProfile = TRAY_PROFILE.PROFILE_SMA;

/**
 * Requisitos de persona: cada tipo lo revisa un solo perfil (CAMO → Salud ocupacional; SEGURO y el resto → Gestor).
 * Provisional hasta que lo envíe el backend.
 */
export const PERSON_REQUIREMENT_REVIEWER: Readonly<Record<string, TrayProfile>> = {
  CAMO: TRAY_PROFILE.PROFILE_SALUD,
  SEGURO: TRAY_PROFILE.PROFILE_GESTOR,
};
export const DEFAULT_PERSON_REQUIREMENT_REVIEWER: TrayProfile = TRAY_PROFILE.PROFILE_GESTOR;

/** Si el perfil revisa (aprueba / observa) ese tipo de requisito de persona. */
export function reviewsPersonRequirement(profile: string, tipo: string): boolean {
  const reviewer =
    PERSON_REQUIREMENT_REVIEWER[tipo.toUpperCase()] ?? DEFAULT_PERSON_REQUIREMENT_REVIEWER;
  return reviewer === profile;
}

/**
 * Si un requisito de persona aplica a la solicitud: solo cuando la etapa que lo revisa está en su ciclo
 * (`entry-trays/cicle`). Ej.: una Visita Técnica sin etapa Salud Ocupacional no pide el CAMO.
 * Sin etapas (cargando o error) se muestran todos.
 */
export function personRequirementInCycle(
  tipo: string,
  stages: readonly string[] | undefined,
): boolean {
  if (!stages?.length) return true;
  const reviewer =
    PERSON_REQUIREMENT_REVIEWER[tipo.toUpperCase()] ?? DEFAULT_PERSON_REQUIREMENT_REVIEWER;
  const stage = STAGE_BY_PROFILE[reviewer];
  return !stage || stages.some((name) => name.toLowerCase() === stage.toLowerCase());
}

/** Si el perfil revisa requisitos de personas (SMA no: solo ve los documentos de la solicitud). */
export function reviewsPeople(profile: string): boolean {
  return (
    profile === DEFAULT_PERSON_REQUIREMENT_REVIEWER ||
    Object.values(PERSON_REQUIREMENT_REVIEWER).includes(profile as TrayProfile)
  );
}

/** Si el perfil revisa documentos de la solicitud (Salud ocupacional no: solo ve a las personas). */
export function reviewsDocuments(profile: string): boolean {
  return (
    profile === DEFAULT_DOCUMENT_REVIEWER ||
    Object.values(CATEGORY_REVIEWER).includes(profile as TrayProfile)
  );
}

/** Si el perfil revisa un documento de esa `category` (GESTOR → Gestor; SMA y el resto → SMA). */
export function reviewsDocument(profile: string, category: string): boolean {
  return (CATEGORY_REVIEWER[category.toUpperCase()] ?? DEFAULT_DOCUMENT_REVIEWER) === profile;
}

export function personRequirementLabel(tipo: string): string {
  return PERSON_REQUIREMENT_LABELS[tipo.toUpperCase()] ?? (tipo || 'Requisito');
}

/** Pantalla de resultado (Figma 12 · Enviada y 13 · Aprobada / Observada / Corregida / Rechazada / Vencida). */
export interface OutcomeView {
  readonly title: string;
  readonly message: string;
  readonly color: StatusColor;
  /** El solicitante puede corregir y reenviar. */
  readonly canResubmit?: boolean;
  /** Ya no admite cambios: se ofrece crear otra solicitud. */
  readonly newRequest?: boolean;
}

export const REQUEST_OUTCOME_VIEW: Readonly<Record<string, OutcomeView>> = {
  IN_REVIEW: { title: 'Enviada', message: 'Tu solicitud se envió a revisión.', color: 'info' },
  SEND: { title: 'Enviada', message: 'Tu solicitud se envió a revisión.', color: 'info' },
  APPROVED: {
    title: 'Aprobada',
    message: 'La solicitud completó las etapas configuradas.',
    color: 'success',
  },
  OBSERVED: {
    title: 'Observada',
    message: 'Hay un requisito observado. Corrígelo y vuelve a enviar.',
    color: 'danger',
  },
  CORRECTED: {
    title: 'Por completar',
    message: 'Documento reemplazado. La solicitud está lista para reenviar.',
    color: 'slate',
    canResubmit: true,
  },
  REJECTED: {
    title: 'Rechazada',
    message: 'La revisión finalizó sin aprobación. Consulta el historial.',
    color: 'danger',
  },
  EXPIRED: {
    title: 'Vencida',
    message: 'La vigencia de ingreso finalizó. Crea una nueva solicitud.',
    color: 'danger',
    newRequest: true,
  },
};

/** Resultado a mostrar según el estado; una observada sin documentos observados ya está corregida. */
export function requestOutcome(estado: string, observedDocuments: number): OutcomeView | null {
  const key = estado.toUpperCase();
  if (key === 'OBSERVED' && observedDocuments === 0) return REQUEST_OUTCOME_VIEW['CORRECTED'];
  return REQUEST_OUTCOME_VIEW[key] ?? null;
}

/** La revisión terminó: ya no se aprueba, observa ni envía. */
export function isClosedStatus(estado: string): boolean {
  return ['APPROVED', 'REJECTED', 'EXPIRED'].includes(estado.toUpperCase());
}
