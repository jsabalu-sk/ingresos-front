import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import {
  NotificationCenterService,
  NotificationNavigatorService,
  NotificationQuery,
  NotificationRepository,
} from '@core/notifications';
import { ToastService } from '@core/services/toast.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import { NotificationListComponent, PushPromptComponent } from '@shared/notifications';
import {
  ButtonComponent,
  EmptyStateComponent,
  PageTitleComponent,
  PaginatorComponent,
  SkeletonComponent,
} from '@shared/ui';

const PAGE_SIZE_OPTIONS = [20, 50, 100] as const;

/** P-22 · Notificaciones: todos los avisos del usuario en la empresa, por páginas. */
@Component({
  selector: 'app-notifications-page',
  imports: [
    ButtonComponent,
    EmptyStateComponent,
    PageTitleComponent,
    PaginatorComponent,
    SkeletonComponent,
    NotificationListComponent,
    PushPromptComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  templateUrl: './notifications.page.html',
})
export class NotificationsPage {
  private readonly repository = inject(NotificationRepository);
  private readonly center = inject(NotificationCenterService);
  private readonly toast = inject(ToastService);
  protected readonly navigator = inject(NotificationNavigatorService);

  protected readonly pageSizeOptions = PAGE_SIZE_OPTIONS;
  protected readonly query = signal<NotificationQuery>({ page: 1, pageSize: PAGE_SIZE_OPTIONS[0] });
  protected readonly notifications = tenantResource({
    params: () => this.query(),
    stream: (query) => this.repository.list(query),
  });
  protected readonly items = computed(() => this.notifications.value()?.items ?? []);
  protected readonly total = computed(() => this.notifications.value()?.total ?? 0);
  private readonly unreadIds = computed(() =>
    this.items()
      .filter((n) => !n.read)
      .map((n) => n.id),
  );
  protected readonly hasUnread = computed(() => this.unreadIds().length > 0);
  protected readonly marking = signal(false);

  constructor() {
    // Llegó un aviso o cambió una lectura: recarga la página actual.
    const initial = this.center.changes();
    effect(() => {
      if (this.center.changes() !== initial) untracked(() => this.notifications.reload());
    });
  }

  protected goToPage(page: number): void {
    this.query.update((q) => ({ ...q, page }));
  }

  protected changePageSize(pageSize: number): void {
    this.query.set({ page: 1, pageSize });
  }

  /** Marca como leídos los avisos de esta página (el backend los marca de a uno). */
  protected async markPageRead(): Promise<void> {
    if (this.marking()) return;
    this.marking.set(true);
    const saved = await this.center.markRead(this.unreadIds());
    this.marking.set(false);
    if (!saved) this.toast.error('No se pudieron marcar todas como leídas. Inténtalo de nuevo.');
  }
}
