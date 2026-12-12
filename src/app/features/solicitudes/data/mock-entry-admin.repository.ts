import { Observable, defer, delay, of, throwError } from 'rxjs';
import { ApproverUserOption } from '@core/approvers';
import { TRAY_PROFILE, TrayProfile } from '@core/config/profiles';
import { Id, PagedResult } from '@core/models';
import { EntryAdminDetail, EntryApprover } from '../models/entry-admin.model';
import { EntryListQuery, EntryRequestDetail, EntryTray } from '../models/entry-request.model';
import { EntryAdminRepository } from './entry-admin.repository';

const DELAY = 300;

/** Solicitud de ejemplo; `stages`: estado de la etapa de cada perfil aprobador. */
function entry(
  index: number,
  data: Pick<EntryRequestDetail, 'tipo' | 'estado'> & Partial<EntryRequestDetail>,
  stages: readonly (readonly [TrayProfile, string])[],
): EntryAdminDetail {
  const requestId = `ejemplo-${index}`;
  return {
    request: {
      trayId: '',
      requestId,
      numero: `EJEMPLO-000${index}`,
      perfil: '',
      trayType: 'viewer',
      ubicacion: 'Sociedad de ejemplo - Sede de ejemplo',
      sociedad: 'Sociedad de ejemplo',
      sede: 'Sede de ejemplo',
      responsable: 'Responsable de ejemplo',
      inicio: '2026-12-14T05:00:00.000Z',
      fin: '2027-01-31T05:00:00.000Z',
      solicitada: null,
      proveedor: null,
      pedido: null,
      motivo: null,
      ...data,
    },
    approvers: stages.map(([perfil, estado], i): EntryApprover => ({
      id: `${requestId}-${perfil}`,
      perfil,
      usuarioId: `${requestId}-usuario-${i + 1}`,
      nombre: `Aprobador de ejemplo ${i + 1}`,
      email: `aprobador${i + 1}@example.com`,
      estado,
    })),
  };
}

const motivo = { descripcion: 'Motivo de ejemplo', detalle: '' };

const ENTRIES: readonly EntryAdminDetail[] = [
  entry(
    1,
    {
      tipo: 'Contratista',
      estado: 'SEND',
      proveedor: {
        nombre: 'Proveedor de ejemplo',
        tipoDocumento: 'RUC',
        numeroDocumento: '20000000001',
      },
      pedido: {
        numero: 'OC-EJEMPLO-1',
        descripcion: 'Servicio de ejemplo',
        moneda: 'PEN',
        monto: 1500,
        contrato: '',
      },
    },
    [
      [TRAY_PROFILE.PROFILE_GESTOR, 'APPROVED'],
      [TRAY_PROFILE.PROFILE_SMA, 'PENDING'],
      [TRAY_PROFILE.PROFILE_SALUD, 'PENDING'],
    ],
  ),
  entry(2, { tipo: 'Visita Técnica', estado: 'PENDING', motivo }, [
    [TRAY_PROFILE.PROFILE_GESTOR, 'PENDING'],
  ]),
  entry(3, { tipo: 'Visita Administrativa', estado: 'APPROVED', motivo }, [
    [TRAY_PROFILE.PROFILE_GESTOR, 'APPROVED'],
  ]),
];

function toRow({ request }: EntryAdminDetail): EntryTray {
  return {
    id: request.requestId,
    numero: request.numero,
    tipo: request.tipo,
    sede: request.sede,
    proveedor: request.proveedor?.nombre ?? null,
    responsable: request.responsable,
    pedido: request.pedido?.numero ?? null,
    inicio: request.inicio,
    fin: request.fin,
    estado: request.estado,
  };
}

/** Sin servicio de administración (pendientes con backend 59): datos de ejemplo; los cambios viven en memoria. */
export class MockEntryAdminRepository implements EntryAdminRepository {
  private entries = ENTRIES;

  list(query: EntryListQuery): Observable<PagedResult<EntryTray>> {
    return defer(() => {
      const { page, limit, orderNumber = '', providerDocument = '' } = query;
      const found = this.entries.filter(
        ({ request }) =>
          (request.pedido?.numero ?? '').toLowerCase().includes(orderNumber.toLowerCase()) &&
          (request.proveedor?.numeroDocumento ?? '').includes(providerDocument),
      );
      const start = (page - 1) * limit;
      return of({
        items: found.slice(start, start + limit).map(toRow),
        total: found.length,
        page,
        pageSize: limit,
      });
    }).pipe(delay(DELAY));
  }

  detail(requestId: string): Observable<EntryAdminDetail> {
    return defer(() => {
      const found = this.entries.find((e) => e.request.requestId === requestId);
      return found
        ? of(found).pipe(delay(DELAY))
        : throwError(() => new Error('Solicitud de ejemplo no encontrada'));
    });
  }

  changeApprover(approverId: Id, user: ApproverUserOption): Observable<void> {
    return defer(() => {
      this.entries = this.entries.map((e) => ({
        ...e,
        approvers: e.approvers.map((a) =>
          a.id === approverId
            ? { ...a, usuarioId: user.id, nombre: user.nombre, email: user.email }
            : a,
        ),
      }));
      return of(undefined);
    }).pipe(delay(DELAY));
  }
}
