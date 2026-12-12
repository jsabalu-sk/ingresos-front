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
import { AccountRecoveryRepository } from './auth/data/account-recovery.repository';
import { ApiAccountRecoveryRepository } from './auth/data/api-account-recovery.repository';
import { AuthRepository } from './auth/data/auth.repository';
import { ApiAuthRepository } from './auth/data/api-auth.repository';
import { MockAccountRecoveryRepository } from './auth/data/mock-account-recovery.repository';
import { AppConfig } from './config/app-config.model';
import { APP_CONFIG } from './config/app-config.token';
import { DATA_SOURCES } from './config/data-sources';
import { ApiEntryTypeRepository } from './entry-types/api-entry-type.repository';
import { EntryTypeRepository } from './entry-types/entry-type.repository';
import { LocalEntryTypeRepository } from './entry-types/local-entry-type.repository';
import { SESSION } from './config/session';
import { provideRepository } from './data/provide-repository';
import { ApiFileRepository } from './files/api-file.repository';
import { FileRepository } from './files/file.repository';
import { apiHeadersInterceptor } from './api/api-headers.interceptor';
import { authInterceptor } from './api/auth.interceptor';
import { credentialsInterceptor } from './api/credentials.interceptor';
import { errorInterceptor } from './api/error.interceptor';
import { tenantInterceptor } from './api/tenant.interceptor';
import { ThemeService } from './services/theme.service';
import { ApiCompanyRepository } from './tenant/data/api-company.repository';
import { CompanyRepository } from './tenant/data/company.repository';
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
    { provide: AuthRepository, useClass: ApiAuthRepository },
    provideRepository(AccountRecoveryRepository, {
      source: DATA_SOURCES.ACCOUNT_RECOVERY,
      api: ApiAccountRecoveryRepository,
      mock: MockAccountRecoveryRepository,
    }),
    { provide: CompanyRepository, useClass: ApiCompanyRepository },
    { provide: FileRepository, useClass: ApiFileRepository },
    // Documentos requeridos desde el backend; el resto del tipo de ingreso sigue local por empresa.
    LocalEntryTypeRepository,
    { provide: EntryTypeRepository, useClass: ApiEntryTypeRepository },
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
    provideAppInitializer(() => {
      const tenants = inject(TenantService);
      const theme = inject(ThemeService);
      effect(() => theme.apply(tenants.current()?.theme));
    }),
  ]);
}
