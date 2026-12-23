import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import {
  AppNotification,
  NotificationCenterService,
  NotificationNavigatorService,
} from '@core/notifications';
import { NotificationListComponent, PushPromptComponent } from '@shared/notifications';
import { IconComponent } from '@shared/ui';

/** Cuántos avisos muestra el desplegable. */
const LATEST_COUNT = 5;

/** Campana de la barra superior: últimos avisos y acceso a todos. */
@Component({
  selector: 'app-notification-menu',
  imports: [RouterLink, IconComponent, NotificationListComponent, PushPromptComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Sin `relative`: el desplegable se alinea al borde derecho de app-user-menu y no se sale en móvil.
  host: {
    class: 'flex shrink-0',
    '(document:click)': 'closeOnOutside($event)',
    '(document:keydown.escape)': 'open.set(false)',
  },
  templateUrl: './notification-menu.component.html',
})
export class NotificationMenuComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly center = inject(NotificationCenterService);
  private readonly navigator = inject(NotificationNavigatorService);

  /** Se abrió el desplegable (para cerrar el menú de usuario). */
  readonly opened = output<void>();

  protected readonly paths = APP_PATHS;
  protected readonly open = signal(false);
  protected readonly latest = computed(() => this.center.items().slice(0, LATEST_COUNT));
  protected readonly unread = this.center.unreadCount;
  protected readonly unreadLabel = computed(() => (this.unread() > 9 ? '9+' : `${this.unread()}`));
  protected readonly buttonLabel = computed(() =>
    this.unread() ? `Notificaciones, ${this.unread()} sin leer` : 'Notificaciones',
  );

  /** Abre o cierra el desplegable. */
  protected toggle(): void {
    this.open.update((v) => !v);
    if (!this.open()) return;
    this.opened.emit();
    // Sin permiso del navegador no llega nada en vivo: se actualiza al abrir.
    this.center.refresh();
  }

  /** Abre la pantalla del aviso y lo marca como leído. */
  protected select(notification: AppNotification): void {
    this.open.set(false);
    this.navigator.open(notification);
  }

  /** Cierra el desplegable al hacer clic fuera de él. */
  protected closeOnOutside(event: MouseEvent): void {
    // composedPath: el elemento pulsado puede haberse quitado ya de la pantalla.
    if (!event.composedPath().includes(this.host.nativeElement)) this.open.set(false);
  }
}
