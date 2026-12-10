import { Observable } from 'rxjs';
import { PasswordResetRequest } from '@core/models';

export abstract class AccountRecoveryRepository {
  /** Pide el envío de instrucciones para recuperar la cuenta. */
  abstract requestPasswordReset(request: PasswordResetRequest): Observable<void>;
}
