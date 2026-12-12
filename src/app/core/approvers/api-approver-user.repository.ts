import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { toApproverUserOptions } from './approver-user-mappers';
import { ApproverUserOption } from './approver-user.model';
import { ApproverUserRepository } from './approver-user.repository';

@Injectable()
export class ApiApproverUserRepository implements ApproverUserRepository {
  private readonly api = inject(ApiService);

  // GET /mantainer/list-approvers: solo usuarios con rol aprobador.
  list(): Observable<readonly ApproverUserOption[]> {
    return this.api.get<unknown>('mantainer/list-approvers').pipe(map(toApproverUserOptions));
  }
}
