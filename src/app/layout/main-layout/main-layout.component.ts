import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ActiveProfileService } from '@core/auth/active-profile.service';
import { AuthService } from '@core/auth/auth.service';
import { TenantService } from '@core/tenant/tenant.service';
import { APP_PATHS } from '@core/config/app-paths';
import { UserMenuComponent } from '../components/user-menu/user-menu.component';
import { NavigationService } from '../navigation/navigation.service';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, UserMenuComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // overflow-hidden: la página nunca hace scroll; solo <main> (y el menú) tienen scroll propio.
  host: {
    class: 'flex h-screen flex-col overflow-hidden',
    '(document:keydown.escape)': 'sidebarOpen.set(false)',
  },
  templateUrl: './main-layout.component.html',
})
export class MainLayoutComponent {
  protected readonly navigation = inject(NavigationService);
  protected readonly tenants = inject(TenantService);
  protected readonly profile = inject(ActiveProfileService);
  protected readonly paths = APP_PATHS;
  protected readonly sidebarOpen = signal(false);

  constructor() {
    // Ya dentro del portal: carga el perfil real (GET /auth/me). Un 401 cierra la sesión desde el interceptor.
    inject(AuthService)
      .loadProfile()
      .pipe(takeUntilDestroyed())
      .subscribe({ error: () => undefined });
  }
}
