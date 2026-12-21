import { TRAY_PROFILE } from '@core/config/profiles';
import { describe, expect, it } from 'vitest';
import {
  toEntryHistoryEvent,
  toAddCustomerToEntryDto,
  toEntryPerson,
  toEntryStage,
  toCreateEntryDocumentDto,
  toCreateEntryDto,
  toCreatedEntryRequest,
  toEntryDocument,
  toEntryRequestDetail,
  toEntryTrayPage,
  toResponsible,
} from './entry-mappers';
import { toLocation, toOrganization } from '@core/locations';

describe('entry-mappers', () => {
  it('convierte las respuestas reales de los catálogos', () => {
    expect(
      toOrganization({ organization_id: 'o1', company_name: 'Sector Lima', is_active: true }),
    ).toEqual({ id: 'o1', nombre: 'Sector Lima' });
    expect(
      toLocation({ location_id: 'l1', location_name: 'Planta Centro A', organization_id: 'o1' }),
    ).toEqual({
      id: 'l1',
      nombre: 'Planta Centro A',
      organizationId: 'o1',
    });
    expect(
      toResponsible({ usuario_id: 'u1', usuario_nombre: 'Usuario 1', usuario_email: 'u1@x.com' }),
    ).toEqual({
      id: 'u1',
      nombre: 'Usuario 1',
      email: 'u1@x.com',
    });
    expect(
      toCreatedEntryRequest({ entry_request_id: 'r1', entry_number: 'SOL-2026-0000000004' }),
    ).toEqual({
      id: 'r1',
      numero: 'SOL-2026-0000000004',
    });
  });

  it('no envía las secciones que no vienen', () => {
    const dto = toCreateEntryDto({
      tipo: 'Visita Técnica',
      sedeId: 'l1',
      inicio: '2026-12-01T13:00:00.000Z',
      fin: '2026-12-03T23:00:00.000Z',
      responsableId: 'u1',
      requiereInduccion: true,
      motivo: { descripcion: ' Reunión ', detalle: 'Revisión de equipos' },
    });
    expect(dto).toEqual({
      type_entry: 'Visita Técnica',
      location_id: 'l1',
      initial_date: '2026-12-01T13:00:00.000Z',
      final_date: '2026-12-03T23:00:00.000Z',
      responsible_id: 'u1',
      required_induction: true,
      motive: { motive_description: 'Reunión', motive_detail: 'Revisión de equipos' },
    });
    expect('provider' in dto).toBe(false);
    expect('order' in dto).toBe(false);
  });

  it('convierte la bandeja real y deja en null lo que no llega', () => {
    const page = toEntryTrayPage(
      {
        trays: [
          {
            entry_tray_id: 't1',
            entry_number: 'SOL-2026-0000000003',
            location_name: 'Planta Centro A',
            type_entry: 'Visita Administrativa',
            initial_date: '2026-11-24T16:20:54.170Z',
            final_date: '2026-11-30T16:20:54.171Z',
            request_status: 'PENDING',
            provider_name: null,
            order_number: null,
          },
        ],
        pagination: { limit: 5, page: 2, total: 6, totalPages: 2 },
      },
      { page: 1, limit: 10 },
    );
    expect(page.total).toBe(6);
    expect(page.page).toBe(2);
    expect(page.pageSize).toBe(5);
    expect(page.items[0]).toMatchObject({
      id: 't1',
      sede: 'Planta Centro A',
      proveedor: null,
      responsable: null,
      estado: 'PENDING',
    });
  });

  it('convierte el detalle real de entry-trays/info', () => {
    const detail = toEntryRequestDetail({
      tray: {
        entry_tray_id: 'c3fa',
        entry_request_id: '0c2e',
        request_status: 'PENDING',
        tray_profile: 'user_sma',
        tray_type: 'approver',
      },
      entryRequest: {
        type_entry: 'Contratista',
        request_date: '2026-11-25T12:07:13.575Z',
        entry_number: 'SOL-2026-0000000002',
        initial_date: '2026-11-24T16:20:54.170Z',
        final_date: '2026-11-30T16:20:54.171Z',
        location_full_name: 'Sector Lima - Planta Centro A',
      },
      provider: {
        document_number: '20873654287',
        document_type: 'RUC',
        provider_name: 'STARK SAC',
      },
      reason: null,
      order: {
        order_amount: '800000.00',
        order_contract_number: 'HILJA',
        order_description: 'Trabajo equipos',
        order_number: '10029223987',
        order_type_currency: 'PEN',
      },
    });
    expect(detail).toMatchObject({
      trayId: 'c3fa',
      numero: 'SOL-2026-0000000002',
      perfil: TRAY_PROFILE.PROFILE_SMA,
      trayType: 'approver',
      sociedad: 'Sector Lima',
      sede: 'Planta Centro A',
      responsable: null,
      motivo: null,
    });
    expect(detail.proveedor).toEqual({
      nombre: 'STARK SAC',
      tipoDocumento: 'RUC',
      numeroDocumento: '20873654287',
    });
    expect(detail.pedido).toMatchObject({
      numero: '10029223987',
      monto: 800000,
      moneda: 'PEN',
      contrato: 'HILJA',
    });
  });

  it('convierte un documento real de entry-documents', () => {
    expect(
      toEntryDocument({
        entry_document_id: 'c2fa',
        category: 'SMA',
        type_document: 'SMA',
        status_final: 'uploaded',
        url_name: 'captura.png',
        url_storage: 'bb57.png',
      }),
    ).toEqual({
      id: 'c2fa',
      categoria: 'SMA',
      tipo: 'SMA',
      estado: 'uploaded',
      archivo: 'captura.png',
      storageKey: 'bb57.png',
      enviado: false,
    });
  });

  it('arma el cuerpo de entry-documents', () => {
    expect(
      toCreateEntryDocumentDto({
        trayId: 't1',
        category: 'SMA',
        typeDocument: 'PLAN_TRABAJO',
        fileId: 'e999',
      }),
    ).toEqual({
      entry_tray_id: 't1',
      category: 'SMA',
      type_document: 'PLAN_TRABAJO',
      document_id: 'e999',
    });
  });

  it('lee una persona de entry-customers con sus requisitos (evaluations)', () => {
    const person = toEntryPerson({
      entry_customer_id: 'ec1',
      customer_id: 'c1',
      document_number: '70000001',
      first_name: 'Prueba',
      paternal_last_name: 'Front',
      maternal_last_name: 'Persona',
      type_document: 'DNI',
      evaluations: [
        {
          entry_customer_evaluation_id: 'ev1',
          type_evaluation: 'CAMO',
          type_response: 'FILE',
          response: '',
          is_send: false,
          status_final: 'pending',
          comments: null,
        },
      ],
    });
    expect(person.id).toBe('ec1');
    expect(person.persona.nombre).toBe('Prueba');
    expect(person.deshabilitada).toBe(false);
    expect(person.requisitos).toEqual([
      {
        id: 'ev1',
        tipo: 'CAMO',
        respuesta: 'FILE',
        valor: '',
        enviado: false,
        archivo: null,
        estado: 'pending',
        comentario: null,
      },
    ]);
  });

  it('reconoce a una persona deshabilitada', () => {
    expect(toEntryPerson({ entry_customer_id: 'a', disabled_cus: true }).deshabilitada).toBe(true);
    expect(toEntryPerson({ entry_customer_id: 'a', disabled_cus: false }).deshabilitada).toBe(
      false,
    );
  });

  it('arma el cuerpo de POST /entry-customers', () => {
    expect(
      toAddCustomerToEntryDto({
        trayId: 't1',
        persona: {
          tipoDocumento: 'DNI',
          numeroDocumento: '70000001 ',
          nombre: 'Ana',
          apellidoPaterno: 'Torres',
          apellidoMaterno: 'Rojas',
        },
      }),
    ).toEqual({
      entry_tray_id: 't1',
      customer: {
        type_document: 'DNI',
        document_number: '70000001',
        first_name: 'Ana',
        paternal_last_name: 'Torres',
        maternal_last_name: 'Rojas',
      },
    });
  });

  it('lee una etapa del ciclo (entry-trays/cicle)', () => {
    expect(
      toEntryStage({ tray_profile: 'SMA', request_status: 'PENDING', usuario_nombre: 'Usuario 1' }),
    ).toEqual({ nombre: 'SMA', estado: 'PENDING', responsable: 'Usuario 1' });
  });

  it('lee un evento del historial con datos opcionales', () => {
    expect(
      toEntryHistoryEvent({
        action: 'Solicitud creada',
        usuario_nombre: 'Usuario 1',
        created_at: '2026-11-26T10:00:00Z',
      }),
    ).toEqual({
      accion: 'Solicitud creada',
      usuario: 'Usuario 1',
      fecha: '2026-11-26T10:00:00Z',
      comentario: null,
    });
  });
});
