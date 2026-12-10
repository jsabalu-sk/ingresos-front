import { Observable, delay, of } from 'rxjs';
import { PasswordResetRequest } from '@core/models';
import { AccountRecoveryRepository } from './account-recovery.repository';

export class MockAccountRecoveryRepository implements AccountRecoveryRepository {
  requestPasswordReset(_request: PasswordResetRequest): Observable<void> {
    return of(undefined).pipe(delay(600));
  }
}
