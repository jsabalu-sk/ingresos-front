import { AppConfig } from '@core/config/app-config.model';
import { publicEnv } from './public-env';

export const environment: AppConfig = {
  production: true,
  appName: 'ingresa',
  apiUrl: '/api',
  useMock: false,
  // Roles y permisos aún no definidos: todo visible.
  enforceRoles: false,
  tenantHeader: 'X-Tenant-Id',
  googleClientId: publicEnv.googleClientId,
  refreshInCookie: publicEnv.refreshInCookie,
  defaultTheme: { primaryColor: '#143b70' },
  defaultLocale: 'es-PE',
  defaultCurrency: 'PEN',
};
