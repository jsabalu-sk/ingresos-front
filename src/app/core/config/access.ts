import { TRAY_PROFILE, TrayProfile } from './profiles';
import { ROLES, Role } from './roles';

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
  /** Bandeja y detalle de solicitudes. */
  requests: [],
  newRequest: ONLY_RESPONSIBLE,
  inductions: REQUESTS_ONLY,
  gate: ONLY_RESPONSIBLE,
  settings: ONLY_RESPONSIBLE,
  /** Administración → Solicitudes (todas, sin perfil, y cambio de aprobadores). */
  entryAdmin: ONLY_RESPONSIBLE,
  /** Aprobar o rechazar ampliaciones de fecha: ningún perfil de bandeja (solo Administrador y Developer). */
  extensionReview: [...ONLY_RESPONSIBLE, TRAY_PROFILE.PROFILE_RESPONSIBLE],
  /** Plataforma → Empresas. */
  platform: ONLY_RESPONSIBLE,
} as const satisfies Readonly<Record<string, readonly TrayProfile[]>>;

export type AccessKey = keyof typeof HIDDEN_FOR;

/** Indica si un usuario con esas bandejas puede usar la función; sin bandejas (p. ej. administrador) puede. */
export function canAccess(trayProfiles: readonly TrayProfile[], access: AccessKey): boolean {
  const hidden: readonly TrayProfile[] = HIDDEN_FOR[access];
  return trayProfiles.length === 0 || trayProfiles.some((p) => !hidden.includes(p));
}

/** Roles que pueden usar cada función (además de Developer, que ve todo). Se aplica con `enforceRoles`. */
export const ROLE_ACCESS = {
  requests: [ROLES.ADMIN, ROLES.APPROVER, ROLES.PROVIDER, ROLES.USER],
  newRequest: [ROLES.ADMIN, ROLES.USER],
  inductions: [ROLES.ADMIN, ROLES.INDUCTION],
  gate: [ROLES.ADMIN, ROLES.GATE],
  settings: [ROLES.ADMIN],
  entryAdmin: [ROLES.ADMIN],
  extensionReview: [ROLES.ADMIN],
  platform: [],
} as const satisfies Readonly<Record<AccessKey, readonly Role[]>>;

/** Indica si los roles permiten la función; Developer siempre puede. */
export function roleAllows(roles: readonly Role[], access: AccessKey): boolean {
  if (roles.includes(ROLES.DEVELOPER)) return true;
  const allowed: readonly Role[] = ROLE_ACCESS[access];
  return roles.some((r) => allowed.includes(r));
}

/** Developer y Administrador ven las cinco bandejas, tengan o no `profiles`. */
export function seesAllTrays(roles: readonly Role[]): boolean {
  return roles.includes(ROLES.DEVELOPER) || roles.includes(ROLES.ADMIN);
}
