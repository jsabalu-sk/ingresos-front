import { Observable } from 'rxjs';
import { NewPasswordRequest, PasswordResetRequest } from '@core/models';

/** Recuperación de la contraseña local: pedir el correo y guardar la nueva con el token. */
export abstract class AccountRecoveryRepository {
  /** Pide el envío de instrucciones para recuperar la cuenta. */
  abstract requestPasswordReset(request: PasswordResetRequest): Observable<void>;
  /** Cambia la contraseña con el token del correo. */
  abstract resetPassword(request: NewPasswordRequest): Observable<void>;
}
