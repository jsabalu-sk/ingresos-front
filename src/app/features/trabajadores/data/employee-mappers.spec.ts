import { describe, expect, it } from 'vitest';
import {
  toActiveEmployeeBlock,
  toBulkEmployeesResult,
  toCreateEmployeeBlockDto,
  toCreateEmployeeDto,
  toEmployeeBlock,
  toEmployeePage,
} from './employee-mappers';

const persona = {
  tipoDocumento: 'DNI',
  numeroDocumento: ' 70000001 ',
  nombre: ' Ana ',
  apellidoPaterno: 'Torres',
  apellidoMaterno: '',
};

describe('toCreateEmployeeDto', () => {
  it('limpia espacios y omite el apellido materno vacío', () => {
    expect(toCreateEmployeeDto(persona)).toEqual({
      type_document: 'DNI',
      document_number: '70000001',
      first_name: 'Ana',
      paternal_last_name: 'Torres',
    });
  });

  it('envía el apellido materno si existe', () => {
    expect(toCreateEmployeeDto({ ...persona, apellidoMaterno: 'Rojas' })).toMatchObject({
      maternal_last_name: 'Rojas',
    });
  });
});

describe('toEmployeePage', () => {
  it('lee la persona, las sedes y la paginación', () => {
    const page = toEmployeePage(
      {
        data: [
          {
            employee_id: 7,
            type_document: 'DNI',
            document_number: '70000001',
            first_name: 'Ana',
            paternal_last_name: 'Torres',
            locations: [{ assignment_id: 3, location_id: 'l1', location_name: 'Sede Lima' }],
          },
        ],
        pagination: { total: 21, page: 2, limit: 10 },
      },
      { page: 1, limit: 10 },
    );
    expect(page).toMatchObject({ total: 21, page: 2, pageSize: 10 });
    expect(page.items[0]).toMatchObject({
      id: '7',
      persona: { numeroDocumento: '70000001', nombre: 'Ana' },
      sedes: [{ id: '3', locationId: 'l1', nombre: 'Sede Lima' }],
    });
  });

  it('acepta la sede anidada en `location`', () => {
    const page = toEmployeePage(
      [{ id: 1, locations: [{ id: 9, location: { location_id: 'l2', name: 'Norte' } }] }],
      { page: 1, limit: 10 },
    );
    expect(page.items[0].sedes[0]).toEqual({ id: '9', locationId: 'l2', nombre: 'Norte' });
    expect(page.total).toBe(1);
  });

  it('falla si la respuesta no trae una lista', () => {
    expect(() => toEmployeePage({ message: 'ok' }, { page: 1, limit: 10 })).toThrow();
  });
});

describe('bloqueos', () => {
  it('lee el bloqueo y si está resuelto', () => {
    expect(
      toEmployeeBlock({
        id: 4,
        start_date: '2026-12-01',
        end_date: '2026-12-31',
        reason: 'Normas',
        resolved_at: '2026-12-10',
      }),
    ).toEqual({
      id: '4',
      inicio: '2026-12-01',
      fin: '2026-12-31',
      motivo: 'Normas',
      resuelto: true,
    });
    expect(toEmployeeBlock({ id: 5 }).resuelto).toBe(false);
  });

  it('arma el cuerpo con el id numérico y fechas yyyy-MM-dd', () => {
    expect(
      toCreateEmployeeBlockDto('7', {
        inicio: '2026-12-17',
        fin: '2026-12-20',
        motivo: ' Normas ',
      }),
    ).toEqual({
      employee_id: 7,
      start_date: '2026-12-17',
      end_date: '2026-12-20',
      reason: 'Normas',
    });
  });
});

describe('toBulkEmployeesResult', () => {
  it('lee los errores por fila', () => {
    const result = toBulkEmployeesResult(
      { created: 1, errors: [{ index: 1, document_number: '70000002', error: 'Ya existe' }] },
      2,
    );
    expect(result).toEqual({
      creados: 1,
      errores: [{ fila: 2, documento: '70000002', mensaje: 'Ya existe' }],
    });
  });

  it('sin conteo, descuenta los errores de lo enviado', () => {
    const result = toBulkEmployeesResult(
      { results: [{ success: true }, { success: false, message: 'Inválido' }] },
      2,
    );
    expect(result.creados).toBe(1);
    expect(result.errores[0].mensaje).toBe('Inválido');
  });
});

describe('toActiveEmployeeBlock', () => {
  it('lee el trabajador plano o anidado', () => {
    expect(toActiveEmployeeBlock({ id: 1, employee_id: 7 }).employeeId).toBe('7');
    expect(toActiveEmployeeBlock({ id: 1, employee: { employee_id: 8 } }).employeeId).toBe('8');
    expect(toActiveEmployeeBlock({ id: 1, employee: { id: 9 } }).employeeId).toBe('9');
    expect(toActiveEmployeeBlock({ id: 1 }).employeeId).toBe('');
  });
});
