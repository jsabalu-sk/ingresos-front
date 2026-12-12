import { TRAY_PROFILE, TrayProfile } from './profiles';

/** Perfiles que solo atienden sus solicitudes: no crean ni usan otros módulos. */
const REQUESTS_ONLY: readonly TrayProfile[] = [
  TRAY_PROFILE.PROFILE_PROVIDER,
  TRAY_PROFILE.PROFILE_SALUD,
];

/** Todos menos el Responsable: lo que solo usa el Responsable (también la ocultan Gestor y SMA). */
const ONLY_RESPONSIBLE: readonly TrayProfile[] = [
  ...REQUESTS_ONLY,
  TRAY_PROFILE.PROFILE_GESTOR,
  TRAY_PROFILE.PROFILE_SMA,
];

/**
 * Funciones que NO ve cada perfil de bandeja (menú, botones y rutas). Se ocultan solo si todas las bandejas del
 * usuario están en la lista: un Proveedor o Salud que además es Responsable las sigue viendo.
 */
export const HIDDEN_FOR = {
  newRequest: ONLY_RESPONSIBLE,
  inductions: REQUESTS_ONLY,
  gate: ONLY_RESPONSIBLE,
  settings: ONLY_RESPONSIBLE,
  /** Administración → Solicitudes (todas, sin perfil, y cambio de aprobadores). */
  entryAdmin: ONLY_RESPONSIBLE,
  /** Reglas por motivo y sede de un tipo de ingreso. */
  entryRules: ONLY_RESPONSIBLE,
  /** Plataforma → Empresas. */
  platform: ONLY_RESPONSIBLE,
} as const satisfies Readonly<Record<string, readonly TrayProfile[]>>;

export type AccessKey = keyof typeof HIDDEN_FOR;

/** Indica si un usuario con esas bandejas puede usar la función; sin bandejas (p. ej. administrador) puede. */
export function canAccess(trayProfiles: readonly TrayProfile[], access: AccessKey): boolean {
  const hidden: readonly TrayProfile[] = HIDDEN_FOR[access];
  return trayProfiles.length === 0 || trayProfiles.some((p) => !hidden.includes(p));
}
