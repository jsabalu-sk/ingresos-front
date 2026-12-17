import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { APP_PATHS } from '@core/config/app-paths';
import { ApiError } from '@core/models';
import { controlError } from '@shared/forms/form-errors';
import { SubmitState } from '@shared/forms/submit-state';
import {
  ButtonComponent,
  FormFieldComponent,
  FormHeadingComponent,
  IconComponent,
  InputGroupComponent,
} from '@shared/ui';

/** Largo de la contraseña que acepta el backend (ResetPasswordDto). */
const MIN_PASSWORD = 6;
const MAX_PASSWORD = 1024;
/** Respuestas que indican un enlace inválido, vencido o ya usado (un 400 muestra el mensaje del backend). */
const INVALID_LINK_STATUSES = [401, 403, 404, 410];
const SAVE_ERROR = 'No se pudo cambiar la contraseña. Inténtalo de nuevo.';

type Field = 'password' | 'confirm';

/** Las dos contraseñas iguales; el error se muestra en "Repite la contraseña". */
function passwordsMatch(group: AbstractControl): ValidationErrors | null {
  const { password, confirm } = group.value as { password: string; confirm: string };
  return confirm && password !== confirm ? { mismatch: true } : null;
}

/** "Nueva contraseña": se abre desde el correo de recuperación con `?token=…` y guarda la contraseña nueva. */
@Component({
  selector: 'app-reset-password-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FormHeadingComponent,
    FormFieldComponent,
    InputGroupComponent,
    IconComponent,
    ButtonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-1 flex-col gap-6' },
  templateUrl: './reset-password.page.html',
})
export class ResetPasswordPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly query = inject(ActivatedRoute).snapshot.queryParamMap;

  protected readonly paths = APP_PATHS;
  protected readonly minPassword = MIN_PASSWORD;
  /** El correo puede traer el token como `token` o `token_id`. */
  protected readonly token = this.query.get('token') ?? this.query.get('token_id') ?? '';

  protected readonly form = this.fb.group(
    {
      password: [
        '',
        [
          Validators.required,
          Validators.minLength(MIN_PASSWORD),
          Validators.maxLength(MAX_PASSWORD),
        ],
      ],
      confirm: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );
  protected readonly submission = new SubmitState();
  private readonly submitted = signal(false);
  protected readonly showPassword = signal(false);
  /** El backend rechazó el token: se ofrece pedir otro correo. */
  protected readonly invalidLink = signal(false);
  protected readonly done = signal(false);

  protected fieldError(field: Field): string | null {
    const control = this.form.controls[field];
    if (field === 'confirm' && !control.errors && this.form.hasError('mismatch'))
      return this.submitted() || control.touched ? 'Las contraseñas no coinciden.' : null;
    return controlError(control, this.submitted());
  }

  protected togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid || !this.token) return;
    this.submission.run(this.auth.resetPassword(this.token, this.form.controls.password.value), {
      errorMessage: (error: ApiError) => {
        if (INVALID_LINK_STATUSES.includes(error.status)) {
          this.invalidLink.set(true);
          return null;
        }
        return error.status === 400 && error.message ? error.message : SAVE_ERROR;
      },
      onSuccess: () => this.done.set(true),
    });
  }
}
