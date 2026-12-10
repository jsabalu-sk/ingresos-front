import { describe, expect, it } from 'vitest';
import { TRAY_PROFILE } from '@core/config/profiles';
import { DEFAULT_ENTRY_TYPES } from './default-entry-types';
import { mergeEntryTypes, requirementKey } from './entry-type-rules';

describe('entry-type-rules', () => {
  it('arma la clave del requisito sin tildes ni espacios', () => {
    expect(requirementKey(' Seguro Vida Ley ')).toBe('SEGURO_VIDA_LEY');
    expect(requirementKey('Certificado de aptitud (médica)')).toBe('CERTIFICADO_DE_APTITUD_MEDICA');
  });

  it('sin nada guardado devuelve los tipos iniciales', () => {
    expect(mergeEntryTypes(DEFAULT_ENTRY_TYPES, null)).toEqual(DEFAULT_ENTRY_TYPES);
  });

  it('aplica lo editado, mantiene el orden e ignora tipos desconocidos o dañados', () => {
    const edited = { ...DEFAULT_ENTRY_TYPES[1], description: 'Editada' };
    const unknown = { ...DEFAULT_ENTRY_TYPES[0], value: 'Otro' };
    const broken = { value: 'Contratista', completedBy: 'nadie' };
    const merged = mergeEntryTypes(DEFAULT_ENTRY_TYPES, [unknown, broken, edited]);
    expect(merged.map((t) => t.value)).toEqual(DEFAULT_ENTRY_TYPES.map((t) => t.value));
    expect(merged[1].description).toBe('Editada');
    expect(merged[0]).toBe(DEFAULT_ENTRY_TYPES[0]);
    expect(merged[0].completedBy).toBe(TRAY_PROFILE.PROFILE_PROVIDER);
  });
});
