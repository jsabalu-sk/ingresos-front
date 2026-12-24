import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AppUpdateService, ConnectionService } from '@core/installation';
import { ButtonComponent } from '@shared/ui';

/** Aviso al pie de la app: sin conexión o versión nueva disponible. */
@Component({
  selector: 'app-notice',
  imports: [ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'pointer-events-none fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 flex justify-center',
    role: 'status',
  },
  templateUrl: './app-notice.component.html',
})
export class AppNoticeComponent {
  protected readonly online = inject(ConnectionService).online;
  protected readonly update = inject(AppUpdateService);
}
