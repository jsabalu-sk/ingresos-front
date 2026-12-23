import { describe, expect, it } from 'vitest';
import { AccessKey, canAccess, roleAllows, seesAllTrays } from './access';
import { ROLES } from './roles';
import { TRAY_PROFILE } from './profiles';

const ONLY_RESPONSIBLE: readonly AccessKey[] = [
  'newRequest',
  'settings',
  'entryAdmin',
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

describe('roleAllows', () => {
  it('Developer puede todo, incluso Plataforma', () => {
    expect(roleAllows([ROLES.DEVELOPER], 'platform')).toBe(true);
    expect(roleAllows([ROLES.DEVELOPER], 'settings')).toBe(true);
  });

  it('Administrador puede todo menos Plataforma', () => {
    for (const access of ['requests', 'newRequest', 'inductions', 'gate', 'settings', 'entryAdmin'] as const) {
      expect(roleAllows([ROLES.ADMIN], access)).toBe(true);
    }
    expect(roleAllows([ROLES.ADMIN], 'platform')).toBe(false);
  });

  it('Aprobador y Proveedor solo ven solicitudes; Usuario además crea', () => {
    expect(roleAllows([ROLES.APPROVER], 'requests')).toBe(true);
    expect(roleAllows([ROLES.APPROVER], 'newRequest')).toBe(false);
    expect(roleAllows([ROLES.PROVIDER], 'requests')).toBe(true);
    expect(roleAllows([ROLES.PROVIDER], 'settings')).toBe(false);
    expect(roleAllows([ROLES.USER], 'newRequest')).toBe(true);
  });

  it('Garita e Inducción solo su módulo; varios roles suman', () => {
    expect(roleAllows([ROLES.GATE], 'gate')).toBe(true);
    expect(roleAllows([ROLES.GATE], 'requests')).toBe(false);
    expect(roleAllows([ROLES.INDUCTION], 'inductions')).toBe(true);
    expect(roleAllows([ROLES.GATE, ROLES.INDUCTION], 'inductions')).toBe(true);
    expect(roleAllows([], 'requests')).toBe(false);
  });

  it('Ampliaciones: las decide el Aprobador con bandeja Gestor, no SMA ni Salud', () => {
    const { PROFILE_GESTOR, PROFILE_SMA, PROFILE_SALUD } = TRAY_PROFILE;
    expect(roleAllows([ROLES.APPROVER], 'extensionReview', [PROFILE_GESTOR])).toBe(true);
    expect(roleAllows([ROLES.APPROVER], 'extensionReview', [PROFILE_SMA, PROFILE_GESTOR])).toBe(true);
    expect(roleAllows([ROLES.APPROVER], 'extensionReview', [PROFILE_SMA, PROFILE_SALUD])).toBe(false);
    expect(roleAllows([ROLES.APPROVER], 'extensionReview')).toBe(false);
    expect(roleAllows([ROLES.USER], 'extensionReview', [PROFILE_GESTOR])).toBe(false);
    expect(roleAllows([ROLES.ADMIN], 'extensionReview')).toBe(true);
  });
});

describe('seesAllTrays', () => {
  it('solo Developer y Administrador ven las cinco bandejas', () => {
    expect(seesAllTrays([ROLES.DEVELOPER])).toBe(true);
    expect(seesAllTrays([ROLES.ADMIN])).toBe(true);
    expect(seesAllTrays([ROLES.APPROVER, ROLES.PROVIDER])).toBe(false);
  });
});
