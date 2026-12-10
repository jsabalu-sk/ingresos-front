/** Códigos de perfil de bandeja del backend (`tray_profile`). */
export const TRAY_PROFILE = {
  PROFILE_RESPONSIBLE: 'user_responsible',
  PROFILE_PROVIDER: 'user_provider',
  PROFILE_SMA: 'user_sma',
  PROFILE_GESTOR: 'user_gestor',
  PROFILE_SALUD: 'user_salud',
} as const;

export type TrayProfile = (typeof TRAY_PROFILE)[keyof typeof TRAY_PROFILE];

/** Pestañas de la bandeja, en orden. Cada usuario ve las que le dan sus roles (/auth/me). */
export const TRAY_PROFILES: readonly { value: TrayProfile; label: string }[] = [
  { value: TRAY_PROFILE.PROFILE_RESPONSIBLE, label: 'Responsable' },
  { value: TRAY_PROFILE.PROFILE_PROVIDER, label: 'Proveedor' },
  { value: TRAY_PROFILE.PROFILE_GESTOR, label: 'Gestor' },
  { value: TRAY_PROFILE.PROFILE_SMA, label: 'Seguridad' },
  { value: TRAY_PROFILE.PROFILE_SALUD, label: 'Salud ocupacional' },
];

export const DEFAULT_TRAY_PROFILE: TrayProfile = TRAY_PROFILE.PROFILE_RESPONSIBLE;

export function isTrayProfile(value: unknown): value is TrayProfile {
  return Object.values(TRAY_PROFILE).some((p) => p === value);
}

export function trayProfileLabel(value: TrayProfile): string {
  return TRAY_PROFILES.find((p) => p.value === value)?.label ?? value;
}

/** Perfiles que aprueban en una sede (Aprobadores · `mantainer/association-location`). */
export type ApproverProfile = Extract<
  TrayProfile,
  | typeof TRAY_PROFILE.PROFILE_GESTOR
  | typeof TRAY_PROFILE.PROFILE_SMA
  | typeof TRAY_PROFILE.PROFILE_SALUD
>;

const APPROVER_VALUES: readonly ApproverProfile[] = [
  TRAY_PROFILE.PROFILE_GESTOR,
  TRAY_PROFILE.PROFILE_SMA,
  TRAY_PROFILE.PROFILE_SALUD,
];

export const APPROVER_PROFILES: readonly { value: ApproverProfile; label: string }[] =
  APPROVER_VALUES.map((value) => ({ value, label: trayProfileLabel(value) }));

export function isApproverProfile(value: unknown): value is ApproverProfile {
  return APPROVER_VALUES.some((v) => v === value);
}
