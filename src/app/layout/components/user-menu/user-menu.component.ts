import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { AuthService } from '@core/auth/auth.service';
import { ROLE_LABELS } from '@core/config/roles';
import { AppInstallService } from '@core/installation';
import { TenantService } from '@core/tenant/tenant.service';
import { IconComponent } from '@shared/ui';
import { InstallAppModalComponent } from '../install-app-modal/install-app-modal.component';
import { LinkGoogleModalComponent } from '../link-google-modal/link-google-modal.component';
import { NotificationMenuComponent } from '../notification-menu/notification-menu.component';

@Component({
  selector: 'app-user-menu',
  imports: [
    IconComponent,
    NotificationMenuComponent,
    InstallAppModalComponent,
    LinkGoogleModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'relative flex items-center gap-4',
    '(document:click)': 'closeOnOutside($event)',
    '(document:keydown.escape)': 'open.set(false)',
  },
  templateUrl: './user-menu.component.html',
})
export class UserMenuComponent {
  private readonly auth = inject(AuthService);
  private readonly installer = inject(AppInstallService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly tenants = inject(TenantService);

  protected readonly open = signal(false);
  protected readonly linkGoogleOpen = signal(false);
  protected readonly installMode = this.installer.mode;
  protected readonly installStepsOpen = signal(false);
  /** Google vinculado según GET /auth/google/status (null = aún no se sabe o falló). */
  protected readonly googleLinked = signal<boolean | null>(null);
  protected readonly user = this.auth.user;
  protected readonly roleLabel = computed(() => {
    const role = this.user()?.roles[0];
    return role ? ROLE_LABELS[role] : '';
  });
  protected readonly initials = computed(() =>
    (this.user()?.nombre ?? '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join(''),
  );

  /** Abre o cierra el menú del usuario. */
  protected toggle(): void {
    this.open.update((v) => !v);
    if (this.open() && this.googleLinked() !== true) this.loadGoogleStatus();
  }

  /** Consulta si el usuario ya tiene Google vinculado; si falla, se ofrece vincular igual. */
  private loadGoogleStatus(): void {
    this.auth.googleLinked().subscribe({
      next: (linked) => this.googleLinked.set(linked),
      error: () => this.googleLinked.set(null),
    });
  }

  /** Abre el modal para vincular una cuenta de Google. */
  protected openLinkGoogle(): void {
    this.open.set(false);
    this.linkGoogleOpen.set(true);
  }

  /** Instala la app, o muestra los pasos en iPhone y iPad. */
  protected installApp(): void {
    this.open.set(false);
    if (this.installMode() === 'steps') this.installStepsOpen.set(true);
    else void this.installer.install();
  }

  /** Cierra la sesión. */
  protected logout(): void {
    this.open.set(false);
    this.auth.logout();
  }

  /** Cierra el menú al hacer clic fuera de él. */
  protected closeOnOutside(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.open.set(false);
  }
}
