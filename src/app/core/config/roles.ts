/** Roles del sistema (`GET /users/roles`). Distintos de los perfiles de bandeja (`profiles.ts`). */
export const ROLES = {
  /** Ve y usa todo, incluso Plataforma y lo oculto en producción. */
  DEVELOPER: 'developer',
  /** Todo menos Plataforma. */
  ADMIN: 'administrador',
  /** Revisa y aprueba solicitudes en sus bandejas. */
  APPROVER: 'aprobador',
  /** Carga documentos en su bandeja de proveedor. */
  PROVIDER: 'proveedor',
  /** Crea solicitudes y carga documentos. */
  USER: 'usuario',
  GATE: 'garita',
  INDUCTION: 'induccion',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  developer: 'Developer',
  administrador: 'Administrador',
  aprobador: 'Aprobador',
  proveedor: 'Proveedor',
  usuario: 'Usuario',
  garita: 'Garita',
  induccion: 'Inducción',
};
