import { describe, expect, it } from 'vitest';
import { DEFAULT_ENTRY_TYPES, DOCUMENT_CATEGORY } from '@core/entry-types';
import {
  EntryTypeFormValue,
  duplicateKeys,
  toEntryTypeConfig,
  toEntryTypeFormValue,
} from './entry-type-form';

const contratista = DEFAULT_ENTRY_TYPES[0];
const visita = DEFAULT_ENTRY_TYPES[1];

describe('entry-type-form', () => {
  it('ida y vuelta sin cambios devuelve el mismo tipo', () => {
    expect(toEntryTypeConfig(visita.value, toEntryTypeFormValue(visita))).toEqual(visita);
    expect(toEntryTypeConfig(contratista.value, toEntryTypeFormValue(contratista))).toEqual(
      contratista,
    );
  });

  it('quita secciones ocultas, limpia motivos y calcula la clave de los requisitos nuevos', () => {
    const form: EntryTypeFormValue = {
      ...toEntryTypeFormValue(visita),
      label: ' Visita ',
      sections: { provider: 'hidden', order: 'hidden', motive: 'required' },
      motives: [' Reunión ', '', 'Reunión', 'Otros'],
      requirements: [
        {
          key: '',
          label: 'Certificado médico',
          category: DOCUMENT_CATEGORY.SMA,
          required: false,
          templateUrl: ' ',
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
      requirements: [
        { key: 'CERTIFICADO_MEDICO', label: 'Certificado médico', category: 'SMA', required: false },
      ],
    });
  });

  it('sin la sección de motivo no guarda motivos', () => {
    const form = {
      ...toEntryTypeFormValue(visita),
      sections: { provider: 'optional', order: 'hidden', motive: 'hidden' },
    } as const;
    expect(toEntryTypeConfig(visita.value, form).motives).toBeUndefined();
  });

  it('detecta claves repetidas', () => {
    const base = { category: 'SMA', required: true, templateUrl: '', locked: false };
    expect(
      duplicateKeys([
        { ...base, key: '', label: 'Plan de trabajo' },
        { ...base, key: 'plan_trabajo', label: 'Otro' },
        { ...base, key: 'IPERC', label: 'IPERC' },
      ]),
    ).toEqual([]);
    expect(
      duplicateKeys([
        { ...base, key: '', label: 'Plan de trabajo' },
        { ...base, key: 'plan_de_trabajo', label: 'Otro' },
      ]),
    ).toEqual(['PLAN_DE_TRABAJO']);
  });
});
