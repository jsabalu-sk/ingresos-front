import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { handledByCaller, withoutToken } from '@core/api/request-context';
import { NewPasswordRequest, PasswordResetRequest } from '@core/models';

/** Cuerpo de POST /auth/recover-password (RecoverPasswordDto). */
export interface RecoverPasswordDto {
  readonly email: string;
}

/** Cuerpo de POST /auth/reset-password (ResetPasswordDto); la contraseña tiene de 6 a 1024 caracteres. */
export interface ResetPasswordDto {
  readonly token_id: string;
  readonly new_password: string;
}

export function toRecoverPasswordDto(request: PasswordResetRequest): RecoverPasswordDto {
  return { email: request.email.trim() };
}

export function toResetPasswordDto(request: NewPasswordRequest): ResetPasswordDto {
  return { token_id: request.token.trim(), new_password: request.password };
}

// Sin sesión: no se manda token y los errores los muestra la pantalla (sin aviso global).
const context = () => handledByCaller(withoutToken());

/** Recuperación de la contraseña local: pedir el correo y guardar la nueva con el token. */
@Injectable({ providedIn: 'root' })
export class AccountRecoveryRepository {
  private readonly api = inject(ApiService);

  /** Pide el envío de instrucciones para recuperar la cuenta. */
  // Responde 202 haya o no cuenta con ese correo.
  requestPasswordReset(request: PasswordResetRequest): Observable<void> {
    return this.api
      .post<unknown, RecoverPasswordDto>(
        'auth/recover-password',
        toRecoverPasswordDto(request),
        context(),
      )
      .pipe(map(() => undefined));
  }

  /** Cambia la contraseña con el token del correo. */
  resetPassword(request: NewPasswordRequest): Observable<void> {
    return this.api
      .post<unknown, ResetPasswordDto>(
        'auth/reset-password',
        toResetPasswordDto(request),
        context(),
      )
      .pipe(map(() => undefined));
  }
}
