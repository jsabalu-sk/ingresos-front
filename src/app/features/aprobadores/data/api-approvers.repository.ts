import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { Id, PagedResult } from '@core/models';
import {
  ApproverAssignment,
  ApproverQuery,
  ApproverUserOption,
  NewApproverAssignment,
} from '../models/approver.model';
import {
  CreateAssociationLocationDto,
  toApproverPage,
  toApproverUserOptions,
  toCreateAssociationLocationDto,
} from './approver-mappers';
import { ApproversRepository } from './approvers.repository';

const RESOURCE = 'mantainer/association-location';

@Injectable()
export class ApiApproversRepository implements ApproversRepository {
  private readonly api = inject(ApiService);

  // GET ?profile=&page=&limit= (profile obligatorio: vacío responde error).
  list(query: ApproverQuery): Observable<PagedResult<ApproverAssignment>> {
    return this.api
      .get<unknown>(RESOURCE, {
        profile: query.profile,
        page: query.page,
        limit: query.pageSize,
      })
      .pipe(map((body) => toApproverPage(body, query)));
  }

  // POST { location_id, usuario_id, profile }. La respuesta no se usa.
  create(assignment: NewApproverAssignment): Observable<void> {
    return this.api
      .post<unknown, CreateAssociationLocationDto>(
        RESOURCE,
        toCreateAssociationLocationDto(assignment),
      )
      .pipe(map(() => undefined));
  }

  // DELETE /mantainer/association-location/{association_id}. La respuesta no se usa.
  remove(id: Id): Observable<void> {
    return this.api
      .delete<unknown>(`${RESOURCE}/${encodeURIComponent(String(id))}`)
      .pipe(map(() => undefined));
  }

  // GET /mantainer/list-approvers: solo usuarios con rol aprobador.
  users(): Observable<readonly ApproverUserOption[]> {
    return this.api
      .get<unknown>('mantainer/list-approvers')
      .pipe(map((body) => toApproverUserOptions(body)));
  }
}
