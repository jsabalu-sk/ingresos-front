import { TRAY_PROFILE } from '@core/config/profiles';
import { describe, expect, it } from 'vitest';
import {
  EntryPerson,
  hasObservedInsurance,
  pendingRequirements,
  personProgress,
} from './entry-person.model';
import { reviewsDocument, reviewsPersonRequirement } from './entry-review.model';

describe('qué revisa cada perfil', () => {
  it('Salud ocupacional solo revisa el CAMO', () => {
    expect(reviewsPersonRequirement(TRAY_PROFILE.PROFILE_SALUD, 'CAMO')).toBe(true);
    expect(reviewsPersonRequirement(TRAY_PROFILE.PROFILE_SALUD, 'SEGURO')).toBe(false);
    expect(reviewsDocument(TRAY_PROFILE.PROFILE_SALUD, 'GESTOR')).toBe(false);
    expect(reviewsDocument(TRAY_PROFILE.PROFILE_SALUD, 'SMA')).toBe(false);
  });

  it('los documentos se revisan según su category: GESTOR → Gestor; SMA y el resto → SMA', () => {
    expect(reviewsPersonRequirement(TRAY_PROFILE.PROFILE_GESTOR, 'seguro')).toBe(true);
    expect(reviewsDocument(TRAY_PROFILE.PROFILE_GESTOR, 'GESTOR')).toBe(true);
    expect(reviewsDocument(TRAY_PROFILE.PROFILE_GESTOR, 'SMA')).toBe(false);
    expect(reviewsDocument(TRAY_PROFILE.PROFILE_SMA, 'SMA')).toBe(true);
    expect(reviewsDocument(TRAY_PROFILE.PROFILE_SMA, 'DOCUMENTO')).toBe(true);
    expect(reviewsDocument(TRAY_PROFILE.PROFILE_SMA, 'gestor')).toBe(false);
  });

  it('la inducción no la revisa ningún perfil de la solicitud: se aprueba en Inducciones', () => {
    for (const tipo of ['INDUCCION', 'Inducción', 'INDUCTION']) {
      expect(reviewsPersonRequirement(TRAY_PROFILE.PROFILE_GESTOR, tipo)).toBe(false);
      expect(reviewsPersonRequirement(TRAY_PROFILE.PROFILE_SALUD, tipo)).toBe(false);
    }
  });

  it('el avance del revisor solo cuenta lo suyo', () => {
    const person = {
      requisitos: [
        { tipo: 'SEGURO', estado: 'pending', respuesta: 'NONE', valor: '' },
        { tipo: 'CAMO', estado: 'approved', respuesta: 'FILE', valor: 'k' },
      ],
    } as unknown as EntryPerson;
    expect(personProgress(person, TRAY_PROFILE.PROFILE_SALUD)).toMatchObject({
      total: 1,
      approved: 1,
    });
    expect(personProgress(person, TRAY_PROFILE.PROFILE_SALUD).status.label).toBe('Aprobado');
    expect(personProgress(person).status.label).toBe('Cargado');
  });
});

describe('pendingRequirements', () => {
  const person = (...requisitos: object[]) => ({ requisitos }) as unknown as EntryPerson;

  it('un archivo observado impide enviar hasta reemplazarlo', () => {
    expect(
      pendingRequirements(
        person({ tipo: 'CAMO', respuesta: 'FILE', valor: 'k', estado: 'observed' }),
      ),
    ).toBe(1);
    expect(
      pendingRequirements(
        person({ tipo: 'CAMO', respuesta: 'FILE', valor: 'k', estado: 'uploaded' }),
      ),
    ).toBe(0);
    expect(
      pendingRequirements(
        person({ tipo: 'CAMO', respuesta: 'FILE', valor: '', estado: 'pending' }),
      ),
    ).toBe(1);
  });

  it('solo el SEGURO observado permite editar los datos; el CAMO observado no', () => {
    expect(hasObservedInsurance(person({ tipo: 'SEGURO', estado: 'observed' }))).toBe(true);
    expect(hasObservedInsurance(person({ tipo: 'SEGURO', estado: 'pending' }))).toBe(false);
    expect(hasObservedInsurance(person({ tipo: 'CAMO', estado: 'observed' }))).toBe(false);
  });

  it('un SEGURO observado impide enviar hasta que vuelva a pendiente, aunque no pida archivo', () => {
    expect(
      pendingRequirements(
        person({ tipo: 'SEGURO', respuesta: 'NONE', valor: '', estado: 'observed' }),
      ),
    ).toBe(1);
    expect(
      pendingRequirements(
        person({ tipo: 'SEGURO', respuesta: 'NONE', valor: '', estado: 'pending' }),
      ),
    ).toBe(0);
  });
});
