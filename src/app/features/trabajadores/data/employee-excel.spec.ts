import { describe, expect, it } from 'vitest';
import { parseEmployeeRows } from './employee-csv';
import { buildEmployeeTemplate, readEmployeeExcel } from './employee-excel';

describe('plantilla Excel de trabajadores', () => {
  // exceljs es pesado: con toda la suite en paralelo puede pasar de los 5 s por defecto.
  it('se vuelve a leer: títulos y las dos personas de ejemplo, válidas', async () => {
    const rows = await readEmployeeExcel(await buildEmployeeTemplate());
    expect(rows[0][0]).toBe('Tipo de documento');
    const people = parseEmployeeRows(rows);
    expect(people.map((row) => [row.persona.numeroDocumento, row.error])).toEqual([
      ['70000001', null],
      ['001234567', null],
    ]);
  }, 30_000);
});
