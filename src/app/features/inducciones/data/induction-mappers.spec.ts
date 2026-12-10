import { toCreateInductionDto, toInduction } from './induction-mappers';

describe('toInduction', () => {
  it('lee la persona desde `customer` y normaliza tipo y estado', () => {
    const induction = toInduction(
      {
        id: 7,
        customer: {
          type_document: 'DNI',
          document_number: '74829516',
          first_name: 'Ana Lucía',
          paternal_last_name: 'Torres',
          maternal_last_name: 'Rojas',
        },
        type_induction: 'MINA',
        status: 'IN_PROGRESS',
      },
      0,
    );
    expect(induction).toEqual({
      id: '7',
      persona: {
        tipoDocumento: 'DNI',
        numeroDocumento: '74829516',
        nombre: 'Ana Lucía',
        apellidoPaterno: 'Torres',
        apellidoMaterno: 'Rojas',
      },
      tipo: 'mina',
      estado: 'en_progreso',
    });
  });

  it('lee el formato real (plano, cycle_status e induction_result, sin tipo)', () => {
    const base = {
      induction_id: '9f0e',
      type_document: 'DNI',
      document_number: '72845691',
      first_name: 'JUAN CARLOS',
      paternal_last_name: 'PEREZ',
      maternal_last_name: 'GARCIA',
    };
    const pending = toInduction(
      { ...base, cycle_status: 'pending', induction_result: 'pending' },
      0,
    );
    expect(pending.id).toBe('9f0e');
    expect(pending.persona.nombre).toBe('JUAN CARLOS');
    expect(pending.tipo).toBeNull();
    expect(pending.estado).toBe('pendiente');
    expect(
      toInduction({ ...base, cycle_status: 'in_progress', induction_result: 'pending' }, 0).estado,
    ).toBe('en_progreso');
    expect(
      toInduction({ ...base, cycle_status: 'completed', induction_result: 'approved' }, 0).estado,
    ).toBe('aprobado');
    expect(
      toInduction({ ...base, cycle_status: 'completed', induction_result: 'disapproved' }, 0)
        .estado,
    ).toBe('desaprobado');
  });

  it('usa valores por defecto si faltan datos', () => {
    const induction = toInduction({ document_number: '1' }, 3);
    expect(induction.id).toBe('1-3');
    expect(induction.tipo).toBeNull();
    expect(induction.estado).toBe('pendiente');
  });
});

describe('toCreateInductionDto', () => {
  it('arma el cuerpo de POST /induction', () => {
    const dto = toCreateInductionDto({
      tipo: 'general',
      persona: {
        tipoDocumento: 'DNI',
        numeroDocumento: ' 74829516 ',
        nombre: 'Ana',
        apellidoPaterno: 'Torres',
        apellidoMaterno: 'Rojas',
      },
    });
    expect(dto).toEqual({
      customer: {
        type_document: 'DNI',
        document_number: '74829516',
        first_name: 'Ana',
        paternal_last_name: 'Torres',
        maternal_last_name: 'Rojas',
      },
      type_induction: 'GENERAL',
    });
  });
});
