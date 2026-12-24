import { toAdminEntryPage, toApproverCandidates, toEntryAdminDetail } from './entry-admin-mappers';

describe('toAdminEntryPage', () => {
  const row = { entry_request_id: 'r1', entry_tray_id: 't1', entry_number: 'SOL-1' };

  it('identifica la fila por la solicitud y lee la paginación', () => {
    const page = toAdminEntryPage(
      { entryRequests: [row], pagination: { page: 2, limit: 5, total: 6 } },
      { page: 1, limit: 10 },
    );
    expect(page).toMatchObject({ total: 6, page: 2, pageSize: 5 });
    expect(page.items[0]).toMatchObject({ id: 'r1', numero: 'SOL-1' });
  });

  it('falla si la respuesta no trae una lista', () => {
    expect(() => toAdminEntryPage({ message: 'ok' }, { page: 1, limit: 5 })).toThrow();
  });
});

describe('toApproverCandidates', () => {
  const row = (id: string, profile: string) => ({
    usuario_id: id,
    user_name: id,
    user_email: `${id}@x.pe`,
    profile,
  });

  it('deja solo a los del perfil de la etapa', () => {
    const body = [row('gestor', 'user_gestor'), row('salud', 'user_salud'), row('sma', 'user_sma')];
    expect(toApproverCandidates(body, 'user_sma')).toEqual([
      { id: 'sma', nombre: 'sma', email: 'sma@x.pe' },
    ]);
  });

  it('encuentra a quien tiene varios perfiles en cada uno de ellos', () => {
    const body = [row('u1', 'user_gestor'), row('u1', 'user_sma')];
    expect(toApproverCandidates(body, 'user_sma')).toHaveLength(1);
    expect(toApproverCandidates(body, 'user_gestor')).toHaveLength(1);
  });
});

describe('toEntryAdminDetail', () => {
  it('une la solicitud con sus aprobadores', () => {
    const detail = toEntryAdminDetail(
      'r1',
      { entryRequest: { entry_number: 'SOL-1', request_status: 'PENDING' } },
      [
        {
          entry_tray_id: 't1',
          tray_profile: 'user_sma',
          usuario_id: 'u1',
          usuario_nombre: 'Ana',
          usuario_email: 'a@x.pe',
          request_status: 'PENDING',
        },
      ],
    );
    expect(detail.request).toMatchObject({ requestId: 'r1', numero: 'SOL-1', estado: 'PENDING' });
    expect(detail.approvers).toEqual([
      {
        id: 't1',
        perfil: 'user_sma',
        usuarioId: 'u1',
        nombre: 'Ana',
        email: 'a@x.pe',
        estado: 'PENDING',
        tipo: '',
      },
    ]);
  });

  it('lee la respuesta real de approvers-asigned', () => {
    const detail = toEntryAdminDetail('r1', {}, [
      {
        entry_tray_id: 't2',
        request_status: 'PENDING',
        tray_profile: 'user_gestor',
        tray_type: 'approver',
        asigned_name: 'admin01',
      },
    ]);
    expect(detail.approvers[0]).toMatchObject({
      id: 't2',
      perfil: 'user_gestor',
      nombre: 'admin01',
      estado: 'PENDING',
      tipo: 'approver',
    });
  });
});
