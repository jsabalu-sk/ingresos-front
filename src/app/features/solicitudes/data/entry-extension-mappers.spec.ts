import { describe, expect, it } from 'vitest';
import {
  toCreateExtensionDto,
  toEntryExtension,
  toExtensionPage,
  toReviewExtensionDto,
} from './entry-extension-mappers';

describe('toCreateExtensionDto', () => {
  it('manda la fecha con la hora de fin del día y el motivo limpio', () => {
    expect(
      toCreateExtensionDto({
        requestId: '12',
        fin: '2026-12-31',
        motivo: ' Más trabajo ',
        fileIds: ['f1'],
      }),
    ).toEqual({
      entry_request_id: '12',
      requested_final_date: '2026-12-31T23:59:59',
      reason: 'Más trabajo',
      file_ids: ['f1'],
    });
  });

  it('omite file_ids sin documentos', () => {
    expect(
      toCreateExtensionDto({ requestId: '12', fin: '2026-12-31', motivo: 'x', fileIds: [] }),
    ).not.toHaveProperty('file_ids');
  });
});

describe('toReviewExtensionDto', () => {
  it('lleva la decisión y el comentario', () => {
    expect(toReviewExtensionDto('REJECTED', ' No procede ')).toEqual({
      decision: 'REJECTED',
      comment: 'No procede',
    });
  });
});

describe('toEntryExtension', () => {
  it('lee una ampliación plana con solicitud y archivos anidados', () => {
    expect(
      toEntryExtension({
        entry_extension_id: 5,
        entry_request: {
          entry_request_id: 'r1',
          correlative: 'ING-0001',
          final_date: '2026-12-20',
        },
        requested_final_date: '2026-12-31T23:59:59',
        reason: 'Adenda',
        status: 'approved',
        requested_by: { first_name: 'Ana', paternal_last_name: 'Torres' },
        created_at: '2026-12-17T10:00:00Z',
        reviewer_name: 'Luis',
        comment: 'Ok',
        files: [{ file: { file_id: 'f1', original_name: 'adenda.pdf', url_storage: 'k1' } }],
      }),
    ).toEqual({
      id: '5',
      requestId: 'r1',
      numero: 'ING-0001',
      finActual: '2026-12-20',
      finSolicitada: '2026-12-31T23:59:59',
      motivo: 'Adenda',
      estado: 'APPROVED',
      solicitante: 'Ana Torres',
      solicitadaEl: '2026-12-17T10:00:00Z',
      revisor: 'Luis',
      comentario: 'Ok',
      revisadaEl: null,
      archivos: [{ id: 'f1', nombre: 'adenda.pdf', storageKey: 'k1' }],
    });
  });
});

describe('toExtensionPage', () => {
  it('lee la lista y la paginación', () => {
    const page = toExtensionPage(
      { data: [{ id: 1 }], pagination: { page: 2, limit: 10, total: 11 } },
      { page: 1, limit: 5 },
    );
    expect(page).toMatchObject({ total: 11, page: 2, pageSize: 10 });
    expect(page.items).toHaveLength(1);
  });

  it('falla si no hay lista', () => {
    expect(() => toExtensionPage({}, { page: 1, limit: 10 })).toThrow();
  });
});
