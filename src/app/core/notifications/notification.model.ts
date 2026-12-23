import { Id } from '@core/models';

/** Dueño de los avisos: usuario y empresa de la sesión. */
export interface NotificationOwner {
  readonly userId: Id;
  readonly companyId: Id;
}

/** Aviso del usuario en la empresa de la sesión. */
export interface AppNotification {
  readonly id: Id;
  readonly title: string;
  readonly body: string;
  /** Ruta relativa de la web que abre el aviso. */
  readonly url: string;
  /** Fecha y hora de creación (ISO); vacía si no llega. */
  readonly createdAt: string;
  readonly read: boolean;
}

/** Lo necesario para abrir un aviso, venga de la campana o del sistema operativo. */
export interface NotificationTarget extends Pick<AppNotification, 'id' | 'url'> {
  /** Empresa del aviso; vacía o sin enviar si es la de la sesión. */
  readonly companyId?: Id;
}

/** Permiso del navegador; `unsupported` si no admite avisos. */
export type PushPermission = NotificationPermission | 'unsupported';
