import { describe, expect, it } from 'vitest';
import {
  changedRequired,
  movedRequirements,
  newRequirements,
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

  describe('cambios al guardar', () => {
    const doc = (name: string, extra: object = {}) => ({ name, category: 'SMA', required: true, ...extra });
    const saved = [doc('A', { id: '1', order: 1 }), doc('B', { id: '2', order: 2 })];

    it('sin cambios no hay nada que enviar', () => {
      expect(newRequirements(saved, saved)).toEqual([]);
      expect(changedRequired(saved, saved)).toEqual([]);
      expect(movedRequirements(saved, saved)).toEqual([]);
    });

    it('crea solo los que no tienen id ni nombre guardado', () => {
      const nuevo = doc('C');
      expect(newRequirements([...saved, nuevo, doc(' a ')], saved)).toEqual([nuevo]);
    });

    it('envía Obligatorio solo del documento que cambió, por id', () => {
      const repeated = [doc('A', { id: '5' }), doc('A', { id: '13', required: false })];
      expect(changedRequired([doc('A', { id: '13', required: true })], repeated)).toEqual([
        { id: '13', required: true },
      ]);
    });

    it('reordena por id y por nombre los recién creados', () => {
      const wanted = [doc('C'), saved[0], saved[1]];
      const after = [...saved, doc('C', { id: '3', order: 3 })];
      expect(movedRequirements(wanted, after)).toEqual([
        { id: '3', order: 1 },
        { id: '1', order: 2 },
        { id: '2', order: 3 },
      ]);
    });
  });
});
