import { describe, expect, it } from 'vitest';
import { AccessKey, canAccess } from './access';
import { TRAY_PROFILE } from './profiles';

const ONLY_RESPONSIBLE: readonly AccessKey[] = [
  'newRequest',
  'settings',
  'entryAdmin',
  'entryRules',
  'platform',
  'gate',
];

describe('canAccess', () => {
  it('Nueva solicitud, Configuraciones, Empresas y Garita: solo el Responsable', () => {
    for (const access of ONLY_RESPONSIBLE) {
      expect(canAccess([TRAY_PROFILE.PROFILE_RESPONSIBLE], access)).toBe(true);
      for (const profile of [
        TRAY_PROFILE.PROFILE_PROVIDER,
        TRAY_PROFILE.PROFILE_SALUD,
        TRAY_PROFILE.PROFILE_GESTOR,
        TRAY_PROFILE.PROFILE_SMA,
      ]) {
        expect(canAccess([profile], access)).toBe(false);
      }
    }
  });

  it('Inducciones: la ven Responsable, Gestor y SMA; no Proveedor ni Salud', () => {
    expect(canAccess([TRAY_PROFILE.PROFILE_RESPONSIBLE], 'inductions')).toBe(true);
    expect(canAccess([TRAY_PROFILE.PROFILE_GESTOR], 'inductions')).toBe(true);
    expect(canAccess([TRAY_PROFILE.PROFILE_SMA], 'inductions')).toBe(true);
    expect(canAccess([TRAY_PROFILE.PROFILE_PROVIDER], 'inductions')).toBe(false);
    expect(canAccess([TRAY_PROFILE.PROFILE_SALUD], 'inductions')).toBe(false);
  });

  it('con varias bandejas basta con que una sea Responsable', () => {
    expect(
      canAccess([TRAY_PROFILE.PROFILE_GESTOR, TRAY_PROFILE.PROFILE_RESPONSIBLE], 'settings'),
    ).toBe(true);
    expect(
      canAccess([TRAY_PROFILE.PROFILE_GESTOR, TRAY_PROFILE.PROFILE_SMA], 'newRequest'),
    ).toBe(false);
  });

  it('un usuario sin bandejas ve todo', () => {
    for (const access of [...ONLY_RESPONSIBLE, 'inductions'] as const) {
      expect(canAccess([], access)).toBe(true);
    }
  });
});
