import { StatusView, StatusViewMap, statusViewFrom } from '@core/entries';
import { Id, IsoDateString } from '@core/models';

/** Estados de una ampliación (`GET /entry-extensions?status`). */
export const EXTENSION_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
} as const;

export type ExtensionStatus = (typeof EXTENSION_STATUS)[keyof typeof EXTENSION_STATUS];
export type ExtensionDecision = Exclude<ExtensionStatus, 'PENDING'>;

export const EXTENSION_STATUS_VIEW: StatusViewMap = {
  PENDING: { label: 'Pendiente', color: 'warning' },
  APPROVED: { label: 'Aprobada', color: 'success' },
  REJECTED: { label: 'Rechazada', color: 'danger' },
};

/** Filtro de la lista: todas o un estado. */
export const EXTENSION_STATUS_FILTERS: readonly { value: ExtensionStatus | ''; label: string }[] = [
  { value: EXTENSION_STATUS.PENDING, label: 'Pendientes' },
  { value: EXTENSION_STATUS.APPROVED, label: 'Aprobadas' },
  { value: EXTENSION_STATUS.REJECTED, label: 'Rechazadas' },
  { value: '', label: 'Todas' },
];

export function extensionStatusView(estado: string): StatusView {
  return statusViewFrom(EXTENSION_STATUS_VIEW, estado);
}

/** Documento adjunto a la ampliación. */
export interface ExtensionFile {
  readonly id: Id;
  readonly nombre: string;
  /** Clave para descargarlo; vacía si el backend no la envía. */
  readonly storageKey: string;
}

/** Pedido de ampliación de la fecha fin de una solicitud (`entry-extensions`). */
export interface EntryExtension {
  readonly id: Id;
  readonly requestId: Id;
  /** Número de la solicitud (ING-…), si viene. */
  readonly numero: string;
  /** Fecha fin antes de la ampliación, si viene. */
  readonly finActual: IsoDateString | null;
  readonly finSolicitada: IsoDateString | null;
  readonly motivo: string;
  readonly estado: string;
  readonly solicitante: string;
  readonly solicitadaEl: IsoDateString | null;
  readonly revisor: string;
  readonly comentario: string;
  readonly revisadaEl: IsoDateString | null;
  readonly archivos: readonly ExtensionFile[];
}

export interface NewExtension {
  readonly requestId: Id;
  /** yyyy-MM-dd; se envía con la hora de fin del día. */
  readonly fin: string;
  readonly motivo: string;
  readonly fileIds: readonly Id[];
}

export interface ExtensionListQuery {
  readonly page: number;
  readonly limit: number;
  readonly status?: ExtensionStatus;
}

export function isPendingExtension(extension: EntryExtension): boolean {
  return extension.estado.toUpperCase() === EXTENSION_STATUS.PENDING;
}

/** Se puede pedir una ampliación si la solicitud no fue rechazada y no hay otra pendiente (vencida sí se amplía). */
export function canRequestExtension(
  requestStatus: string,
  extensions: readonly EntryExtension[],
): boolean {
  if (requestStatus.toUpperCase() === 'REJECTED') return false;
  return !extensions.some(isPendingExtension);
}
