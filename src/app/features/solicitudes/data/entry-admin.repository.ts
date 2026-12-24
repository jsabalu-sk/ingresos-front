import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { ApproverUserOption } from '@core/approvers';
import { Id, PagedResult } from '@core/models';
import { EntryAdminDetail } from '../models/entry-admin.model';
import { EntryListQuery, EntryTray } from '../models';
import {
  ChangeResponsibleDto,
  toAdminEntryPage,
  toApproverCandidates,
  toEntryAdminDetail,
} from './entry-admin-mappers';

const RESOURCE = 'entry-dashboard/entry-request';

/** Administración de solicitudes: todas las de la empresa, sin perfil de bandeja. */
@Injectable({ providedIn: 'root' })
export class EntryAdminRepository {
  private readonly api = inject(ApiService);

  /** El `id` de cada fila es el de la solicitud (`entry_request_id`), no el de una bandeja. */
  list({ page, limit }: EntryListQuery): Observable<PagedResult<EntryTray>> {
    return this.api
      .get<unknown>(RESOURCE, { page, limit })
      .pipe(map((body) => toAdminEntryPage(body, { page, limit })));
  }

  detail(requestId: Id): Observable<EntryAdminDetail> {
    const path = this.requestPath(requestId);
    return forkJoin({
      info: this.api.get<unknown>(`${path}/info`),
      approvers: this.api.get<unknown>(`${path}/approvers-asigned`),
    }).pipe(map(({ info, approvers }) => toEntryAdminDetail(requestId, info, approvers)));
  }

  /** Usuarios que pueden aprobar la etapa de ese perfil en la solicitud. */
  candidates(requestId: Id, perfil: string): Observable<readonly ApproverUserOption[]> {
    return this.api
      .get<unknown>(`${this.requestPath(requestId)}/approvers`)
      .pipe(map((body) => toApproverCandidates(body, perfil)));
  }

  /** Cambia a la persona que aprueba una etapa, solo en esa solicitud. */
  changeApprover(approverId: Id, userId: Id): Observable<void> {
    return this.api
      .post<unknown, ChangeResponsibleDto>(`${RESOURCE}/change-responsible`, {
        entry_tray_id: String(approverId),
        new_responsible_id: String(userId),
      })
      .pipe(map(() => undefined));
  }

  private requestPath(requestId: Id): string {
    return `${RESOURCE}/${encodeURIComponent(requestId)}`;
  }
}
