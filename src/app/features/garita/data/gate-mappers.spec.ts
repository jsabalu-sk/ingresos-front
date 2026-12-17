import {
  toGateMarkList,
  toGateSearchResult,
  toRegisterMarkDto,
  toGateSearchDto,
} from './gate-mappers';

const query = { tipoDocumento: 'DNI', numeroDocumento: ' 70000001 ' };

describe('gate mappers', () => {
  it('arma el cuerpo de búsqueda sin espacios', () => {
    expect(toGateSearchDto(query)).toEqual({
      type_document: 'DNI',
      document_number: '70000001',
    });
  });

  it('lee la persona y una lista de solicitudes', () => {
    const result = toGateSearchResult(
      {
        customer: { first_name: 'Ana', paternal_last_name: 'Pérez', document_number: '70000001' },
        entries: [
          {
            entry_number: 'SOL-1',
            type_entry: 'Visita Técnica',
            request_status: 'APPROVED',
            authorized: true,
            entry_customer_id: 'c1',
            messages: ['Vigente'],
          },
        ],
      },
      query,
    );
    expect(result.persona).toEqual({
      tipoDocumento: 'DNI',
      numeroDocumento: '70000001',
      nombre: 'Ana Pérez',
    });
    expect(result.solicitudes).toEqual([
      {
        personaSolicitudId: 'c1',
        numero: 'SOL-1',
        tipo: 'Visita Técnica',
        estado: 'APPROVED',
        autorizado: true,
        mensaje: 'Vigente',
      },
    ]);
  });

  it('toma la raíz como una sola solicitud y la devuelve al registrar', () => {
    const result = toGateSearchResult(
      {
        entry_number: 'SOL-2',
        type_entry: 'Contratista',
        request_status: 'PENDING',
        authorized: false,
        entry_customer_id: 'c2',
        messages: 'Solicitud no aprobada',
      },
      query,
    );
    expect(result.persona.numeroDocumento).toBe('70000001');
    expect(toRegisterMarkDto(result.solicitudes[0])).toEqual({
      entry_number: 'SOL-2',
      request_status: 'PENDING',
      type_entry: 'Contratista',
      authorized: false,
      entry_customer_id: 'c2',
      messages: 'Solicitud no aprobada',
    });
  });

  it('lee la respuesta real de entry-mark/search (first_name + last_name y entries)', () => {
    const result = toGateSearchResult(
      {
        type_document: 'DNI',
        document_number: '70000001',
        first_name: 'Ana',
        last_name: 'Pérez Soto',
        entries: [
          {
            entry_number: 'SOL-10',
            request_status: 'SEND',
            type_entry: 'Visita Técnica',
            authorized: false,
            entry_customer_id: 'c3',
            messages: 'Solicitud no aprobada',
          },
        ],
      },
      query,
    );
    expect(result.persona.nombre).toBe('Ana Pérez Soto');
    expect(result.solicitudes[0]).toMatchObject({
      numero: 'SOL-10',
      autorizado: false,
      estado: 'SEND',
    });
  });

  it('arma una fila por marca de cada persona, la más reciente primero', () => {
    const person = { type_document: 'DNI', document_number: '12345678', first_name: 'Ana' };
    const marks = toGateMarkList([
      {
        ...person,
        marks: [
          {
            id: 'm1',
            entry_number: 'SOL-1',
            type_entry: 'Contratista',
            type_mark: 'INGRESO',
            messages: '',
            date_mark: '2026-12-04T14:23:17.718817',
          },
          {
            id: 'm2',
            entry_number: 'SOL-1',
            type_entry: 'Contratista',
            type_mark: 'SALIDA',
            messages: '',
            date_mark: '2026-12-04T14:24:16.123892',
          },
        ],
      },
      { ...person, document_number: '12345677', marks: [] },
    ]);
    expect(marks.map((mark) => [mark.id, mark.tipoMarca])).toEqual([
      ['m2', 'SALIDA'],
      ['m1', 'INGRESO'],
    ]);
    expect(marks[1]).toMatchObject({
      numero: 'SOL-1',
      tipo: 'Contratista',
      fecha: '2026-12-04T14:23:17.718817',
      persona: { numeroDocumento: '12345678', nombre: 'Ana' },
    });
  });
});
