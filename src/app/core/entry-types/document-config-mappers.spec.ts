import { describe, expect, it } from 'vitest';
import {
  requirementNameKey,
  toCreateDocumentConfigDto,
  toEntryRequirements,
} from './document-config-mappers';

describe('document-config-mappers', () => {
  it('ordena por order_index y deja al final los que no lo traen', () => {
    const body = [
      { id: 'c', type_document: 'C', category: 'SMA', required: true },
      { id: 'b', type_document: 'B', category: 'GESTOR', required: false, order_index: 2 },
      { id: 'a', type_document: 'A', category: 'SMA', required: 'true', order_index: 1 },
    ];
    expect(toEntryRequirements(body).map((r) => r.name)).toEqual(['A', 'B', 'C']);
    expect(toEntryRequirements(body)[0]).toMatchObject({ order: 1, required: true });
    expect(toEntryRequirements(body)[2].order).toBeUndefined();
  });

  it('usa type_document como nombre e ignora filas sin él', () => {
    expect(
      toEntryRequirements({
        data: [
          { document_config_id: 7, type_document: 'SCTR Salud', category: 'GESTOR', required: true },
          { category: 'SMA' },
        ],
      }),
    ).toEqual([{ id: '7', name: 'SCTR Salud', category: 'GESTOR', required: true }]);
  });

  it('compara nombres sin mayúsculas ni espacios de más', () => {
    expect(requirementNameKey('  SCTR   salud ')).toBe(requirementNameKey('sctr Salud'));
  });

  it('arma el cuerpo de creación', () => {
    expect(
      toCreateDocumentConfigDto('Contratista', {
        name: 'Plan de trabajo',
        category: 'SMA',
        required: true,
      }),
    ).toEqual({ entry_type: 'Contratista', category: 'SMA', type_document: 'Plan de trabajo', required: true });
  });
});
