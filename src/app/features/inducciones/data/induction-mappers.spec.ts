import {
  toAddToEvaluationDto,
  toCreateInductionDto,
  toInduction,
  toInductionDetail,
} from './induction-mappers';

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

describe('toInductionDetail', () => {
  const base = { induction_id: '9f0e', document_number: '72845691', cycle_status: 'in_progress' };

  it('lee evidencia y evaluación; con el ciclo abierto sigue en progreso', () => {
    const induction = toInductionDetail(
      {
        ...base,
        induction_result: 'approved',
        hours_induction: 4,
        start_validity: '2026-12-14T00:00:00.000Z',
        end_validity: '2026-12-15T00:00:00.000Z',
        comment: 'Bien',
        evidences: [{ url_storage: 'a.pdf', url_name: 'uno.pdf' }, { url_storage: 'b.pdf' }],
      },
      '9f0e',
    );
    expect(induction.estado).toBe('en_progreso');
    expect(induction.evidencia).toEqual({ nombre: 'Evidencia', storageKey: 'b.pdf' });
    expect(induction.evaluacion).toEqual({
      inicio: '2026-12-14',
      fin: '2026-12-15',
      horas: 4,
      resultado: 'aprobado',
      comentario: 'Bien',
    });
  });

  it('acepta la respuesta dentro de `data`, sin evidencia ni resultado', () => {
    const induction = toInductionDetail(
      { data: { ...base, induction_result: 'pending', evidences: [] } },
      '9f0e',
    );
    expect(induction.persona.numeroDocumento).toBe('72845691');
    expect(induction.evidencia).toBeUndefined();
    expect(induction.evaluacion).toBeUndefined();
  });
});

describe('toAddToEvaluationDto', () => {
  it('arma el cuerpo y omite el comentario vacío', () => {
    expect(
      toAddToEvaluationDto('9f0e', {
        inicio: '2026-12-14',
        fin: '2026-12-15',
        horas: 8,
        resultado: 'desaprobado',
        comentario: ' ',
      }),
    ).toEqual({
      induction_id: '9f0e',
      start_date: '2026-12-14T00:00:00.000Z',
      end_date: '2026-12-15T00:00:00.000Z',
      induction_result: 'disapproved',
      hours_induction: 8,
    });
  });
});
