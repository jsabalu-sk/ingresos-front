import { describe, expect, it } from 'vitest';
import { parseEmployeeCsv, parseEmployeeRows } from './employee-csv';

describe('parseEmployeeCsv', () => {
  it('lee un CSV con BOM, cabecera y `;`', () => {
    const rows = parseEmployeeCsv(
      '\uFEFFtipo_documento;numero_documento;nombres;apellido_paterno;apellido_materno\n' +
        'DNI;70000001;Ana María;Torres;Rojas\nCE;001234567;Carlos;Gómez;\n',
    );
    expect(rows).toEqual([
      {
        fila: 1,
        persona: {
          tipoDocumento: 'DNI',
          numeroDocumento: '70000001',
          nombre: 'Ana María',
          apellidoPaterno: 'Torres',
          apellidoMaterno: 'Rojas',
        },
        error: null,
      },
      {
        fila: 2,
        persona: {
          tipoDocumento: 'CE',
          numeroDocumento: '001234567',
          nombre: 'Carlos',
          apellidoPaterno: 'Gómez',
          apellidoMaterno: '',
        },
        error: null,
      },
    ]);
  });

  it('acepta `,`, sin cabecera, comillas y el tipo por su nombre', () => {
    const rows = parseEmployeeCsv('carnet de extranjería,A123,"Luis, José",Pérez,\r\n');
    expect(rows[0].persona).toMatchObject({
      tipoDocumento: 'CE',
      nombre: 'Luis, José',
      apellidoMaterno: '',
    });
    expect(rows[0].error).toBeNull();
  });

  it('marca las filas con error y los documentos repetidos', () => {
    const rows = parseEmployeeCsv(
      [
        'tipo_documento;numero_documento;nombres;apellido_paterno;apellido_materno',
        'DNI;123;Ana;Torres;',
        'RUC;20123456789;Ana;Torres;',
        'DNI;70000001;Ana;Torres;',
        'DNI;70000001;Ana;Torres;',
        'DNI;70000002;;Torres;',
      ].join('\n'),
    );
    expect(rows.map((r) => r.error)).toEqual([
      'DNI: 8 dígitos.',
      'Tipo de documento no válido (RUC).',
      null,
      'Documento repetido en el archivo.',
      'Faltan los nombres.',
    ]);
    expect(rows.map((r) => r.fila)).toEqual([1, 2, 3, 4, 5]);
  });

  it('devuelve vacío si no hay filas', () => {
    expect(parseEmployeeCsv('\n  \n')).toEqual([]);
  });
});

describe('parseEmployeeRows', () => {
  it('salta el título de la plantilla Excel y las filas vacías', () => {
    const rows = parseEmployeeRows([
      [
        'Tipo de documento',
        'Número de documento',
        'Nombres',
        'Apellido paterno',
        'Apellido materno (opcional)',
      ],
      ['', '', '', '', ''],
      ['DNI', '70000001', 'Ana', 'Torres', ''],
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ fila: 1, error: null });
  });
});
