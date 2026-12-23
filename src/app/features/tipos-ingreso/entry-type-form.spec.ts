import { describe, expect, it } from 'vitest';
import { DEFAULT_ENTRY_TYPES, DOCUMENT_CATEGORY } from '@core/entry-types';
import {
  EntryTypeFormValue,
  duplicateNames,
  toEntryTypeConfig,
  toEntryTypeFormValue,
} from './entry-type-form';

const contratista = DEFAULT_ENTRY_TYPES[0];
const visita = { ...DEFAULT_ENTRY_TYPES[1], motives: ['Cotización'] };

describe('entry-type-form', () => {
  it('ida y vuelta sin cambios devuelve el mismo tipo', () => {
    expect(toEntryTypeConfig(visita.value, toEntryTypeFormValue(visita))).toEqual(visita);
    expect(toEntryTypeConfig(contratista.value, toEntryTypeFormValue(contratista))).toEqual(
      contratista,
    );
  });

  it('conserva el id de los documentos guardados', () => {
    const saved = {
      ...visita,
      requirements: [{ id: '5', name: 'SCTR_SALUD', category: 'GESTOR', required: true }],
    };
    expect(toEntryTypeConfig(saved.value, toEntryTypeFormValue(saved))).toEqual(saved);
  });

  it('quita secciones ocultas y limpia motivos y nombres de documentos', () => {
    const form: EntryTypeFormValue = {
      ...toEntryTypeFormValue(visita),
      label: ' Visita ',
      sections: { provider: 'hidden', order: 'hidden', motive: 'required' },
      motives: [' Reunión ', '', 'Reunión', 'Otros'],
      requirements: [
        {
          id: null,
          name: ' Certificado médico ',
          category: DOCUMENT_CATEGORY.SMA,
          required: false,
          locked: false,
        },
      ],
    };
    expect(toEntryTypeConfig(visita.value, form)).toEqual({
      value: visita.value,
      label: 'Visita',
      description: visita.description,
      sections: { motive: 'required' },
      completedBy: visita.completedBy,
      motives: ['Reunión', 'Otros'],
      requirements: [{ name: 'Certificado médico', category: 'SMA', required: false }],
    });
  });

  it('sin la sección de motivo no guarda motivos', () => {
    const form = {
      ...toEntryTypeFormValue(visita),
      sections: { provider: 'optional', order: 'hidden', motive: 'hidden' },
    } as const;
    expect(toEntryTypeConfig(visita.value, form).motives).toBeUndefined();
  });

  it('detecta nombres repetidos sin distinguir mayúsculas', () => {
    const base = { id: null, category: 'SMA', required: true, locked: false };
    expect(duplicateNames([{ ...base, name: 'Plan de trabajo' }, { ...base, name: 'IPERC' }])).toEqual([]);
    expect(
      duplicateNames([
        { ...base, name: 'Plan de trabajo' },
        { ...base, name: ' plan de  trabajo' },
      ]),
    ).toEqual(['plan de  trabajo']);
  });
});
