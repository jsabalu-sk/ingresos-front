import { inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { ApproverUserOption } from '@core/approvers';
import { Id, PagedResult } from '@core/models';
import { EntryAdminDetail } from '../models/entry-admin.model';
import { EntryListQuery, EntryTray } from '../models/entry-request.model';
import { ChangeApproverDto, toAdminEntry, toEntryAdminDetail } from './entry-admin-mappers';
import { EntryAdminRepository } from './entry-admin.repository';
import { toEntryTrayPage } from './entry-mappers';

// Endpoints provisionales: el backend aún no los tiene (ver pendientes con backend 59).
export class ApiEntryAdminRepository implements EntryAdminRepository {
  private readonly api = inject(ApiService);

  list(query: EntryListQuery): Observable<PagedResult<EntryTray>> {
    return this.api
      .get<unknown>('entry-admin/list', {
        page: query.page,
        limit: query.limit,
        order_number: query.orderNumber,
        document_provider: query.providerDocument,
      })
      .pipe(map((body) => toEntryTrayPage(body, query, toAdminEntry)));
  }

  detail(requestId: string): Observable<EntryAdminDetail> {
    return this.api
      .get<unknown>('entry-admin/info', { entry_request_id: requestId })
      .pipe(map(toEntryAdminDetail));
  }

  changeApprover(approverId: Id, user: ApproverUserOption): Observable<void> {
    return this.api
      .put<unknown, ChangeApproverDto>('entry-admin/approver', {
        entry_tray_id: String(approverId),
        usuario_id: String(user.id),
      })
      .pipe(map(() => undefined));
  }
}
