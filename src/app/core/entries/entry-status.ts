export type StatusColor = 'slate' | 'info' | 'success' | 'warning' | 'danger';

export interface StatusView {
  readonly label: string;
  readonly color: StatusColor;
}

export type StatusViewMap = Readonly<Record<string, StatusView>>;

/** Etiqueta y color de un estado del backend; uno desconocido se muestra tal cual en gris. */
export function statusViewFrom(views: StatusViewMap, estado: string): StatusView {
  return views[estado.toUpperCase()] ?? { label: estado || '—', color: 'slate' };
}

/** Estados de la solicitud (`request_status`) → etiqueta y color. Solo PENDING está confirmado. */
export const ENTRY_STATUS_VIEW: StatusViewMap = {
  PENDING: { label: 'Por completar', color: 'slate' },
  IN_REVIEW: { label: 'En revisión', color: 'info' },
  /** Lo que deja el backend tras `entry-trays/send` (visto 2026-11-30). */
  SEND: { label: 'En revisión', color: 'info' },
  APPROVED: { label: 'Aprobada', color: 'success' },
  OBSERVED: { label: 'Observada', color: 'danger' },
  EXPIRED: { label: 'Vencida', color: 'danger' },
  REJECTED: { label: 'Rechazada', color: 'danger' },
};

/** Enviada y esperando revisión: `SEND` (backend) o `IN_REVIEW` (nombre esperado / simulado). */
export function isInReviewStatus(estado: string): boolean {
  return ['IN_REVIEW', 'SEND'].includes(estado.toUpperCase());
}

/** Etiqueta y color del estado de la solicitud (Solicitudes y Garita). */
export function entryStatusView(estado: string): StatusView {
  return statusViewFrom(ENTRY_STATUS_VIEW, estado);
}
