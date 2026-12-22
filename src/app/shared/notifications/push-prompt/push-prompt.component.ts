import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { errorStatus } from '@core/api/http-error';
import { PushNotificationsService } from '@core/notifications';
import { ToastService } from '@core/services/toast.service';
import { ButtonComponent } from '@shared/ui';

/** Invita a activar los avisos o explica por qué no se puede; no muestra nada si ya están activos. */
@Component({
  selector: 'app-push-prompt',
  imports: [ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block empty:hidden' },
  templateUrl: './push-prompt.component.html',
})
export class PushPromptComponent {
  private readonly push = inject(PushNotificationsService);
  private readonly toast = inject(ToastService);

  protected readonly permission = this.push.permission;
  protected readonly saving = signal(false);

  /** Pide el permiso del navegador y registra este equipo. */
  protected async enable(): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    try {
      if (await this.push.enable()) this.toast.success('Notificaciones activadas en este navegador.');
    } catch (error) {
      this.toast.error(
        errorStatus(error) === 503
          ? 'El servidor todavía no tiene configuradas las notificaciones.'
          : 'No pudimos activar las notificaciones. Recarga la página para reintentar.',
      );
    } finally {
      this.saving.set(false);
    }
  }
}
