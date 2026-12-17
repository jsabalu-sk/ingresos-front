import { AppConfig } from '@core/config/app-config.model';
import { publicEnv } from './public-env';

export const environment: AppConfig = {
  production: true,
  appName: 'ingresa',
  apiUrl: '/api',
  useMock: false,
  // entryAdmin: conectado, falta confirmarlo con datos reales (pendiente 59). entryRules: sin servicio (60).
  unavailable: ['entryAdmin', 'entryRules'],
  // Roles y permisos aún no definidos: todo visible.
  enforceRoles: true,
  tenantHeader: 'X-Tenant-Id',
  googleClientId: publicEnv.googleClientId,
  refreshInCookie: publicEnv.refreshInCookie,
  defaultTheme: { primaryColor: '#143b70' },
  defaultLocale: 'es-PE',
  defaultCurrency: 'PEN',
};
