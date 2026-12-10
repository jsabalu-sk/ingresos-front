import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  model,
  output,
  signal,
} from '@angular/core';
import { AuthService } from '@core/auth/auth.service';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { ApiError } from '@core/models';
import { ToastService } from '@core/services/toast.service';
import { GoogleSignInComponent, ModalComponent } from '@shared/ui';

/** Vincula una cuenta de Google al usuario de la sesión eligiendo la cuenta en el botón de Google. */
@Component({
  selector: 'app-link-google-modal',
  imports: [ModalComponent, GoogleSignInComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './link-google-modal.component.html',
})
export class LinkGoogleModalComponent {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly open = model(false);
  /** Avisa que la cuenta quedó vinculada. */
  readonly linked = output<void>();

  protected readonly texts = MODAL_TEXTS.linkGoogle;
  protected readonly busy = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  constructor() {
    // Cada vez que se abre empieza sin errores.
    effect(() => {
      if (this.open()) this.errorMessage.set(null);
    });
  }

  /** Con la cuenta elegida: POST /auth/google/link (Bearer de la sesión) y luego POST /auth/google con el mismo credential. */
  protected link(credential: string): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.errorMessage.set(null);
    this.auth.linkGoogle(credential).subscribe({
      next: () => {
        this.linked.emit();
        this.signInWithGoogle(credential);
      },
      error: (error: ApiError) => {
        this.busy.set(false);
        this.errorMessage.set(error.message || this.texts.error);
      },
    });
  }

  // Ya vinculada: entra con Google (la sesión pasa a la de Google). Si falla, se sigue con la sesión actual.
  private signInWithGoogle(credential: string): void {
    this.auth.loginWithGoogle(credential).subscribe({
      next: () => this.finish(),
      error: (error: ApiError) => {
        console.warn('[Google] Vinculada, pero /auth/google falló', {
          status: error.status,
          message: error.message,
        });
        this.finish();
      },
    });
  }

  private finish(): void {
    this.busy.set(false);
    this.toast.success(this.texts.success);
    this.open.set(false);
  }
}
