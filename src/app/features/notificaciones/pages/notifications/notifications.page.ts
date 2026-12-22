import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NotificationCenterService, NotificationNavigatorService } from '@core/notifications';
import { NotificationListComponent, PushPromptComponent } from '@shared/notifications';
import { ButtonComponent, EmptyStateComponent, PageTitleComponent } from '@shared/ui';

/** P-22 · Notificaciones: todos los avisos recibidos en este navegador. */
@Component({
  selector: 'app-notifications-page',
  imports: [
    ButtonComponent,
    EmptyStateComponent,
    PageTitleComponent,
    NotificationListComponent,
    PushPromptComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  templateUrl: './notifications.page.html',
})
export class NotificationsPage {
  protected readonly center = inject(NotificationCenterService);
  protected readonly navigator = inject(NotificationNavigatorService);
}
