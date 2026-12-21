import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { toApproverUserOptions } from './approver-user-mappers';
import { ApproverUserOption } from './approver-user.model';

/** Usuarios con rol aprobador de la empresa activa. */
@Injectable({ providedIn: 'root' })
export class ApproverUserRepository {
  private readonly api = inject(ApiService);

  // GET /mantainer/list-approvers: solo usuarios con rol aprobador.
  list(): Observable<readonly ApproverUserOption[]> {
    return this.api.get<unknown>('mantainer/list-approvers').pipe(map(toApproverUserOptions));
  }
}
