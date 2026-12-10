/** Tiempos y mensajes de la renovación silenciosa de la sesión. */
export const SESSION = {
  /** Cuánto antes del vencimiento del token de acceso se renueva solo. */
  refreshAheadMs: 60 * 1000,
  /** Espera antes de reintentar si la renovación falló por red o servidor (no cierra la sesión). */
  retryMs: 30 * 1000,
  /** Tiempo máximo para recuperar la sesión al abrir la app antes de mostrar la pantalla. */
  restoreTimeoutMs: 10 * 1000,
  /** Toast al cerrar la sesión porque el backend rechazó la renovación. */
  expiredMessage: 'Tu sesión expiró. Vuelve a iniciar sesión.',
} as const;

/** Falla pasajera (sin conexión, servidor caído): se reintenta sin cerrar la sesión. */
export function isTransientError(status: number): boolean {
  return status === 0 || status === 408 || status === 429 || status >= 500;
}
