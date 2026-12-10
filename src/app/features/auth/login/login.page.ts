import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { APP_PATHS } from '@core/config/app-paths';
import { ApiError } from '@core/models';
import { CompanyService } from '@core/tenant/company.service';
import { controlError } from '@shared/forms/form-errors';
import {
  ButtonComponent,
  FormFieldComponent,
  FormHeadingComponent,
  GoogleSignInComponent,
  IconComponent,
  InputGroupComponent,
  Step,
  StepsComponent,
} from '@shared/ui';

type LoginField = 'email' | 'password';


@Component({
  selector: 'app-login-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    StepsComponent,
    FormHeadingComponent,
    FormFieldComponent,
    InputGroupComponent,
    IconComponent,
    ButtonComponent,
    GoogleSignInComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-1 flex-col gap-6' },
  templateUrl: './login.page.html',
})
export class LoginPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly paths = APP_PATHS;
  protected readonly company = inject(CompanyService).selected;
  protected readonly steps: readonly Step[] = [
    { label: 'Empresa', state: 'done' },
    { label: 'Tu cuenta', state: 'current' },
  ];

  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly showPassword = signal(false);
  private readonly submitted = signal(false);

  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  /** Devuelve el mensaje de error del campo, o null si no debe mostrarse. */
  protected fieldError(field: LoginField): string | null {
    return controlError(this.form.controls[field], this.submitted());
  }

  /** Muestra u oculta la contraseña. */
  protected togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  /** Valida las credenciales e inicia sesión en la empresa elegida. */
  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.loading()) return;

    this.startLogin(this.auth.login(this.form.getRawValue()), {
      401: 'Usuario o contraseña incorrectos.',
    });
  }

  /** Inicia sesión con el ID token de Google (la cuenta debe estar vinculada desde el menú de usuario). */
  protected loginWithGoogle(credential: string): void {
    if (this.loading()) return;
    const notLinked =
      'Tu cuenta de Google no está vinculada a esta empresa. Entra con tu correo y contraseña y vincúlala desde tu menú de usuario.';
    this.startLogin(this.auth.loginWithGoogle(credential), { 401: notLinked, 403: notLinked });
  }

  /** Ejecuta el login, va al inicio si funciona o muestra el error (con texto propio por código HTTP). */
  private startLogin(
    login$: Observable<void>,
    messages: Readonly<Partial<Record<number, string>>>,
  ): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    login$.subscribe({
      next: () => {
        this.loading.set(false);
        void this.router.navigateByUrl(APP_PATHS.home);
      },
      error: (error: ApiError) => {
        this.loading.set(false);
        this.errorMessage.set(messages[error.status] ?? error.message);
      },
    });
  }
}
