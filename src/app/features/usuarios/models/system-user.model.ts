/** Usuario del sistema (GET /users). */
export interface SystemUser {
  /** `usuario_id`; null si el backend no lo envía (hoy GET /users no lo trae). */
  readonly id: string | null;
  readonly nombre: string;
  readonly email: string;
  /** `created_at` (solo en GET /users/{id}). */
  readonly creadoEn: string | null;
  /** `updated_at`; null si nunca se modificó. */
  readonly actualizadoEn: string | null;
  /** `documents` del usuario (tipo y número). */
  readonly documentos: readonly UserDocument[];
}

/** Documento de identidad del usuario. */
export interface UserDocument {
  readonly tipo: string;
  readonly numero: string;
}

/** Rol del sistema (GET /users/roles) o asignado a un usuario (GET /users/{id}/roles). */
export interface UserRole {
  /** `rol_id` (uuid): lo que pide POST /users/{id}/roles. */
  readonly id: string;
  readonly nombre: string;
  readonly descripcion: string | null;
}

/** Datos editables de un usuario. */
export interface SystemUserChanges {
  readonly nombre: string;
  readonly email: string;
}

/** Usuario nuevo: la contraseña solo se pide al crear. */
export interface NewSystemUser extends SystemUserChanges {
  readonly password: string;
}
