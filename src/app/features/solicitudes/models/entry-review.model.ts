import { TRAY_PROFILE, TrayProfile } from '@core/config/profiles';
import { Id, IsoDateString } from '@core/models';
import { StatusColor, StatusView, StatusViewMap, statusViewFrom } from '@core/entries';
import { DOCUMENT_CATEGORY } from '@core/entry-types/entry-type.model';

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

/** Etapa del ciclo (`entry-trays/cicle`) que aprueba cada perfil de bandeja. Provisional: confirmar con backend. */
export const STAGE_BY_PROFILE: Readonly<Record<string, string>> = {
  [TRAY_PROFILE.PROFILE_SMA]: 'SMA',
  [TRAY_PROFILE.PROFILE_GESTOR]: 'Gestor Ingresos',
  [TRAY_PROFILE.PROFILE_SALUD]: 'Salud Ocupacional',
};

/**
 * Perfil que revisa cada `category` de documento (POST /entry-documents), que decide a qué bandeja revisora llega.
 * SCTR y Seguro Vida Ley → GESTOR; Plan de trabajo, IPERC, Procedimiento y el resto → SMA.
 */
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
    message: 'Corrige lo observado y vuelve a enviar.',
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

/** Resultado a mostrar según el estado; una observada sin nada observado ya está corregida. */
export function requestOutcome(
  estado: string,
  observedDocuments: number,
  observedPeople = 0,
): OutcomeView | null {
  const key = estado.toUpperCase();
  if (key !== 'OBSERVED') return REQUEST_OUTCOME_VIEW[key] ?? null;
  if (!observedDocuments && !observedPeople) return REQUEST_OUTCOME_VIEW['CORRECTED'];
  return { ...REQUEST_OUTCOME_VIEW['OBSERVED'], message: observedMessage(observedDocuments, observedPeople) };
}

/** "Hay 1 documento y 2 personas con observaciones…". */
function observedMessage(documents: number, people: number): string {
  return `Hay ${countText(documents, people)} con observaciones. Corrige lo observado y vuelve a enviar.`;
}

/** "1 documento y 2 personas" (omite lo que está en cero). */
export function countText(documents: number, people: number): string {
  return [
    documents ? `${documents} ${documents === 1 ? 'documento' : 'documentos'}` : '',
    people ? `${people} ${people === 1 ? 'persona' : 'personas'}` : '',
  ]
    .filter(Boolean)
    .join(' y ');
}

/** Lo que falta enviar al salir: solicitud completa o a medias, revisión terminada o a medias. */
export type PendingSend = 'request' | 'incomplete' | 'review' | 'partialReview';

/** Decide si se avisa al salir de la solicitud sin haber enviado. */
export function pendingSend(state: {
  /** Cargó, corrigió o revisó algo desde que abrió la solicitud. */
  readonly changed: boolean;
  /** Solicitante: puede enviar o reenviar. */
  readonly canSend: boolean;
  readonly ready: boolean;
  /** Revisor: puede enviar su revisión. */
  readonly canReview: boolean;
  /** Aprobó u observó todo lo que le toca. */
  readonly reviewed: boolean;
  /** Su decisión ya se envió. */
  readonly decided: boolean;
}): PendingSend | null {
  if (state.canSend) {
    if (state.ready) return 'request';
    return state.changed ? 'incomplete' : null;
  }
  if (!state.canReview) return null;
  if (!state.reviewed) return state.changed ? 'partialReview' : null;
  return state.changed || !state.decided ? 'review' : null;
}

/** La revisión terminó: ya no se aprueba, observa ni envía. */
export function isClosedStatus(estado: string): boolean {
  return ['APPROVED', 'REJECTED', 'EXPIRED'].includes(estado.toUpperCase());
}

/**
 * La solicitud completa terminó para los revisores: todas las etapas aprobadas, o rechazada o vencida. La bandeja de un
 * revisor queda APPROVED cuando aprueba su etapa, aunque falten las demás; sin etapas se usa ese estado.
 */
export function isRequestFinished(estado: string, stages: readonly EntryStage[]): boolean {
  if (estado.toUpperCase() !== 'APPROVED' || !stages.length) return isClosedStatus(estado);
  return stages.every((stage) => stage.estado.toUpperCase() === 'APPROVED');
}
