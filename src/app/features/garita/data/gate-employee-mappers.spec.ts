import { describe, expect, it } from 'vitest';
import {
  toEmployeeMarkList,
  toEmployeeMarkType,
  toGateEmployeeResult,
} from './gate-employee-mappers';

const query = { tipoDocumento: 'DNI', numeroDocumento: ' 70000001 ' };

describe('toGateEmployeeResult', () => {
  it('lee al trabajador anidado y si está autorizado', () => {
    expect(
      toGateEmployeeResult(
        {
          employee: {
            first_name: 'Ana',
            paternal_last_name: 'Torres',
            document_number: '70000001',
          },
          authorized: true,
          messages: ['Sede Lima'],
        },
        query,
      ),
    ).toEqual({
      persona: { tipoDocumento: 'DNI', numeroDocumento: '70000001', nombre: 'Ana Torres' },
      autorizado: true,
      mensaje: 'Sede Lima',
    });
  });

  it('sin autorización explícita no autoriza y muestra el motivo', () => {
    const result = toGateEmployeeResult(
      { first_name: 'Ana', is_authorized: 'false', message: 'Bloqueo vigente' },
      query,
    );
    expect(result.autorizado).toBe(false);
    expect(result.mensaje).toBe('Bloqueo vigente');
    expect(result.persona.numeroDocumento).toBe('70000001');
  });
});

describe('toEmployeeMarkType', () => {
  it('lee el tipo en la raíz o en `mark`', () => {
    expect(toEmployeeMarkType({ type_entry: 'SALIDA' })).toBe('SALIDA');
    expect(toEmployeeMarkType({ type_mark: 'salida' })).toBe('SALIDA');
    expect(toEmployeeMarkType({ mark: { type_mark: 'INGRESO' } })).toBe('INGRESO');
    expect(toEmployeeMarkType({ ok: true })).toBeNull();
  });
});

describe('toEmployeeMarkList', () => {
  it('acepta marcas planas y personas con `marks`, la más reciente primero', () => {
    const marks = toEmployeeMarkList([
      {
        id: 1,
        type_document: 'DNI',
        document_number: '70000001',
        first_name: 'Ana',
        type_mark: 'INGRESO',
        date_mark: '2026-12-17T08:00:00',
      },
      {
        employee: { type_document: 'DNI', document_number: '70000002', first_name: 'Luis' },
        marks: [{ id: 2, type_mark: 'SALIDA', date_mark: '2026-12-17T09:00:00' }],
      },
    ]);
    expect(marks.map((m) => m.autorizado)).toEqual(marks.map(() => null));
    expect(marks.map((m) => [m.id, m.tipoMarca, m.persona.nombre])).toEqual([
      ['2', 'SALIDA', 'Luis'],
      ['1', 'INGRESO', 'Ana'],
    ]);
    expect(marks[0].numero).toBe('');
  });

  it('lee type_entry y authorized de la respuesta real', () => {
    const [ok, denied] = toEmployeeMarkList([
      { id: 3, type_entry: 'SALIDA', authorized: true, date_mark: '2026-12-17T10:00:00' },
      { id: 4, type_entry: 'INGRESO', authorized: false, date_mark: '2026-12-17T09:30:00' },
    ]);
    expect([ok.tipoMarca, ok.autorizado]).toEqual(['SALIDA', true]);
    expect([denied.tipoMarca, denied.autorizado]).toEqual(['INGRESO', false]);
  });
});
