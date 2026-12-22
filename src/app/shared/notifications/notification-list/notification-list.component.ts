import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FormatService } from '@core/format/format.service';
import { AppNotification } from '@core/notifications';

/** Lista de avisos: la usan la campana y la página de notificaciones. */
@Component({
  selector: 'app-notification-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './notification-list.component.html',
})
export class NotificationListComponent {
  private readonly format = inject(FormatService);

  readonly items = input.required<readonly AppNotification[]>();
  readonly selected = output<AppNotification>();

  protected date(receivedAt: number): string {
    return this.format.dateTime(new Date(receivedAt));
  }
}
