import { describe, expect, it } from 'vitest';
import { canAccess } from './access';
import { TRAY_PROFILE } from './profiles';

describe('canAccess', () => {
  it('oculta Nueva solicitud, Inducciones, Garita y Configuraciones al Proveedor', () => {
    const provider = [TRAY_PROFILE.PROFILE_PROVIDER];
    expect(canAccess(provider, 'newRequest')).toBe(false);
    expect(canAccess(provider, 'inductions')).toBe(false);
    expect(canAccess(provider, 'gate')).toBe(false);
    expect(canAccess(provider, 'settings')).toBe(false);
  });

  it('a Salud ocupacional le oculta lo mismo que al Proveedor', () => {
    const salud = [TRAY_PROFILE.PROFILE_SALUD];
    expect(canAccess(salud, 'newRequest')).toBe(false);
    expect(canAccess(salud, 'inductions')).toBe(false);
    expect(canAccess(salud, 'gate')).toBe(false);
    expect(canAccess(salud, 'settings')).toBe(false);
    expect(
      canAccess([TRAY_PROFILE.PROFILE_PROVIDER, TRAY_PROFILE.PROFILE_SALUD], 'newRequest'),
    ).toBe(false);
  });

  it('las muestra si además tiene otra bandeja', () => {
    expect(
      canAccess([TRAY_PROFILE.PROFILE_PROVIDER, TRAY_PROFILE.PROFILE_RESPONSIBLE], 'newRequest'),
    ).toBe(true);
  });

  it('Gestor y SMA no ven Garita, pero sí lo demás', () => {
    for (const profile of [TRAY_PROFILE.PROFILE_GESTOR, TRAY_PROFILE.PROFILE_SMA]) {
      expect(canAccess([profile], 'gate')).toBe(false);
      expect(canAccess([profile], 'newRequest')).toBe(true);
      expect(canAccess([profile], 'inductions')).toBe(true);
    }
  });

  it('las muestra a otros perfiles y a usuarios sin bandeja', () => {
    expect(canAccess([TRAY_PROFILE.PROFILE_RESPONSIBLE], 'gate')).toBe(true);
    expect(canAccess([], 'settings')).toBe(true);
  });
});
