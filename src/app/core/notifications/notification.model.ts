import { Id } from '@core/models';

/** Dueño de los avisos: usuario y empresa de la sesión. */
export interface NotificationOwner {
  readonly userId: Id;
  readonly companyId: Id;
}

/** Aviso recibido en este navegador (lo guarda `public/sw.js`). */
export interface AppNotification extends NotificationOwner {
  readonly id: Id;
  readonly title: string;
  readonly body: string;
  /** Ruta relativa de la web que abre el aviso. */
  readonly url: string;
  /** Momento de llegada (milisegundos desde 1970). */
  readonly receivedAt: number;
  readonly read: boolean;
}

/** Lo necesario para abrir un aviso, venga de la campana o del sistema operativo. */
export type NotificationTarget = Pick<AppNotification, 'id' | 'url' | 'companyId'>;

/** Permiso del navegador; `unsupported` si no admite avisos. */
export type PushPermission = NotificationPermission | 'unsupported';
