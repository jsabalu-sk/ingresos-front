import { TRAY_PROFILE } from '@core/config/profiles';
import { describe, expect, it } from 'vitest';
import { reviewsDocuments, reviewsPeople } from './entry-request.model';

describe('reviewsPeople', () => {
  it('SMA solo ve documentos; Gestor y Salud revisan personas', () => {
    expect(reviewsPeople(TRAY_PROFILE.PROFILE_SMA)).toBe(false);
    expect(reviewsPeople(TRAY_PROFILE.PROFILE_GESTOR)).toBe(true);
    expect(reviewsPeople(TRAY_PROFILE.PROFILE_SALUD)).toBe(true);
  });

  it('Salud ocupacional no revisa documentos; SMA y Gestor sí', () => {
    expect(reviewsDocuments(TRAY_PROFILE.PROFILE_SALUD)).toBe(false);
    expect(reviewsDocuments(TRAY_PROFILE.PROFILE_SMA)).toBe(true);
    expect(reviewsDocuments(TRAY_PROFILE.PROFILE_GESTOR)).toBe(true);
  });
});
