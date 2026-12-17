import { inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { ApproverUserOption, toApproverUserOptions } from '@core/approvers';
import { Id, PagedResult } from '@core/models';
import { EntryAdminDetail } from '../models/entry-admin.model';
import { EntryListQuery, EntryTray } from '../models';
import { ChangeResponsibleDto, toAdminEntryPage, toEntryAdminDetail } from './entry-admin-mappers';
import { EntryAdminRepository } from './entry-admin.repository';

const RESOURCE = 'entry-dashboard/entry-request';

export class ApiEntryAdminRepository implements EntryAdminRepository {
  private readonly api = inject(ApiService);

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

  candidates(requestId: Id): Observable<readonly ApproverUserOption[]> {
    return this.api
      .get<unknown>(`${this.requestPath(requestId)}/approvers`)
      .pipe(map(toApproverUserOptions));
  }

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
