import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { PasswordResetRequest } from '@core/models';
import { AccountRecoveryRepository } from './account-recovery.repository';

// Provisional: el backend aún no tiene este endpoint.
export class ApiAccountRecoveryRepository implements AccountRecoveryRepository {
  private readonly api = inject(ApiService);

  requestPasswordReset(request: PasswordResetRequest): Observable<void> {
    return this.api.post<void, PasswordResetRequest>('auth/password-reset', request);
  }
}
