import { AppConfig } from '@core/config/app-config.model';
import { publicEnv } from './public-env';

export const environment: AppConfig = {
  production: true,
  appName: 'ingresa',
  apiUrl: '/api',
  // Los roles deciden qué ve y usa cada persona.
  enforceRoles: true,
  tenantHeader: 'X-Tenant-Id',
  googleClientId: publicEnv.googleClientId,
  refreshInCookie: publicEnv.refreshInCookie,
  defaultTheme: { primaryColor: '#1e5f8e' },
  defaultLocale: 'es-PE',
  defaultCurrency: 'PEN',
};
