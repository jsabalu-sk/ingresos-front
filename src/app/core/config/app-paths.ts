export const APP_PATHS = {
  searchTenant: '/auth/buscar-empresa',
  selectTenant: '/auth/seleccionar-empresa',
  login: '/auth/login',
  recoverAccount: '/auth/recuperar-cuenta',
  recoverySent: '/auth/correo-enviado',
  /** Enlace del correo de recuperación: el backend debe apuntar aquí con ?token=… */
  resetPassword: '/auth/nueva-contrasena',
  home: '/inicio',
  notifications: '/notificaciones',
  inductions: '/inducciones',
  inductionNew: '/inducciones/nueva',
  inductionCollaborators: '/inducciones/colaboradores',
  requestNew: '/solicitudes/nueva',
  requestInbox: '/solicitudes/bandeja',
  requestAdmin: '/solicitudes/administracion',
  requestExtensions: '/solicitudes/ampliaciones',
  accessGate: '/control-acceso/garita',
  settingsCompanies: '/configuracion/sociedades-sedes',
  settingsApprovers: '/configuracion/aprobadores',
  settingsRequestTypes: '/configuracion/solicitudes-ingreso',
  settingsUsers: '/configuracion/usuarios-permisos',
  settingsWorkers: '/configuracion/trabajadores',
  platformCompanies: '/plataforma/empresas',
} as const;

export type AppPath = (typeof APP_PATHS)[keyof typeof APP_PATHS];
