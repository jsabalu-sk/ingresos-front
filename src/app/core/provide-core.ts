import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeEsPE from '@angular/common/locales/es-PE';
import {
  EnvironmentProviders,
  LOCALE_ID,
  effect,
  inject,
  makeEnvironmentProviders,
  provideAppInitializer,
} from '@angular/core';
import { firstValueFrom, of, timeout } from 'rxjs';
import { AuthService } from './auth/auth.service';
import { SessionKeeperService } from './auth/session-keeper.service';
import { AppConfig } from './config/app-config.model';
import { APP_CONFIG } from './config/app-config.token';
import { SESSION } from './config/session';
import { apiHeadersInterceptor } from './api/api-headers.interceptor';
import { authInterceptor } from './api/auth.interceptor';
import { credentialsInterceptor } from './api/credentials.interceptor';
import { errorInterceptor } from './api/error.interceptor';
import { tenantInterceptor } from './api/tenant.interceptor';
import { AppInstallService, AppUpdateService } from './installation';
import { NotificationNavigatorService, PushNotificationsService } from './notifications';
import { ThemeService } from './services/theme.service';
import { TenantService } from './tenant/tenant.service';

registerLocaleData(localeEsPE);

/** Registra la configuración, HTTP, interceptores, autenticación y tema de la aplicación. */
export function provideCore(config: AppConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: APP_CONFIG, useValue: config },
    { provide: LOCALE_ID, useValue: config.defaultLocale },
    provideHttpClient(
      withInterceptors([
        apiHeadersInterceptor,
        credentialsInterceptor,
        authInterceptor,
        tenantInterceptor,
        errorInterceptor,
      ]),
    ),
    // Primero: el navegador avisa muy pronto que la app se puede instalar.
    provideAppInitializer(() => {
      inject(AppInstallService).start();
      inject(AppUpdateService).start();
    }),
    // Antes de mostrar pantallas: recupera o renueva la sesión (p. ej. al volver al día siguiente).
    provideAppInitializer(() =>
      firstValueFrom(
        inject(AuthService)
          .restoreSession()
          .pipe(timeout({ first: SESSION.restoreTimeoutMs, with: () => of(undefined) })),
      ),
    ),
    // Renovación silenciosa de los tokens mientras la app está abierta.
    provideAppInitializer(() => inject(SessionKeeperService).start()),
    // Avisos: suscripción de este navegador y apertura de los que se tocan.
    provideAppInitializer(() => {
      inject(PushNotificationsService).start();
      inject(NotificationNavigatorService).start();
    }),
    provideAppInitializer(() => {
      const tenants = inject(TenantService);
      const theme = inject(ThemeService);
      effect(() => theme.apply(tenants.current()?.theme));
    }),
  ]);
}
