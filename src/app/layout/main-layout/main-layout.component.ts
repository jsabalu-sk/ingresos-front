import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { TenantService } from '@core/tenant/tenant.service';
import { APP_PATHS } from '@core/config/app-paths';
import { IconComponent } from '@shared/ui';
import { UserMenuComponent } from '../components/user-menu/user-menu.component';
import { NavigationService } from '../navigation/navigation.service';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, UserMenuComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // overflow-hidden: la página nunca hace scroll; solo <main> (y el menú) tienen scroll propio.
  host: {
    class: 'safe-area flex h-dvh overflow-hidden',
    '(document:keydown.escape)': 'sidebarOpen.set(false)',
  },
  templateUrl: './main-layout.component.html',
})
export class MainLayoutComponent {
  protected readonly navigation = inject(NavigationService);
  protected readonly tenants = inject(TenantService);
  private readonly auth = inject(AuthService);
  protected readonly paths = APP_PATHS;
  protected readonly sidebarOpen = signal(false);
  /** Rol del usuario tal como lo envía el backend (no el perfil de bandeja activo). */
  protected readonly roleLabel = computed(() => (this.auth.user()?.roleNames ?? []).join(' · '));

  constructor() {
    // Ya dentro del portal: carga el perfil real (GET /auth/me). Un 401 cierra la sesión desde el interceptor.
    this.auth
      .loadProfile()
      .pipe(takeUntilDestroyed())
      .subscribe({ error: () => undefined });
  }
}
