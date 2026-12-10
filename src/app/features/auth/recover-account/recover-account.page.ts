import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { APP_PATHS } from '@core/config/app-paths';
import { ApiError } from '@core/models';
import { CompanyService } from '@core/tenant/company.service';
import { controlError } from '@shared/forms/form-errors';
import {
  ButtonComponent,
  FormFieldComponent,
  FormHeadingComponent,
  InputGroupComponent,
} from '@shared/ui';
import { RecoverySentState } from '../recovery-sent/recovery-sent.page';

@Component({
  selector: 'app-recover-account-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    FormHeadingComponent,
    FormFieldComponent,
    InputGroupComponent,
    ButtonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-1 flex-col gap-6' },
  templateUrl: './recover-account.page.html',
})
export class RecoverAccountPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly company = inject(CompanyService).selected;

  protected readonly paths = APP_PATHS;
  protected readonly description = computed(
    () =>
      `Ingresa el correo asociado a tu cuenta de ${this.company()?.nombre ?? 'tu empresa'}. ` +
      'Te enviaremos las instrucciones para recuperar el acceso.',
  );

  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  private readonly submitted = signal(false);

  protected readonly form = this.fb.group({
    email: [
      (history.state as Partial<RecoverySentState> | null)?.email ?? '',
      [Validators.required, Validators.email],
    ],
  });

  /** Devuelve el mensaje de error del correo, o null si no debe mostrarse. */
  protected emailError(): string | null {
    return controlError(this.form.controls.email, this.submitted());
  }

  /** Pide al backend el envío de instrucciones y pasa a la confirmación. */
  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.loading()) return;

    const email = this.form.controls.email.value.trim();
    this.loading.set(true);
    this.errorMessage.set(null);
    this.auth.requestPasswordReset(email).subscribe({
      next: () => {
        this.loading.set(false);
        const state: RecoverySentState = { email };
        void this.router.navigateByUrl(APP_PATHS.recoverySent, { state });
      },
      error: (error: ApiError) => {
        this.loading.set(false);
        this.errorMessage.set(error.message);
      },
    });
  }
}
