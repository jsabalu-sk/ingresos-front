import { AppConfig } from '@core/config/app-config.model';
import { publicEnv } from './public-env';

export const environment: AppConfig = {
  production: true,
  appName: 'ingresa',
  apiUrl: '/api',
  useMock: false,
  // Sin servicio en el backend (pendiente 59): quitar cuando exista.
  unavailable: ['entryAdmin'],
  // Roles y permisos aún no definidos: todo visible.
  enforceRoles: false,
  tenantHeader: 'X-Tenant-Id',
  googleClientId: publicEnv.googleClientId,
  refreshInCookie: publicEnv.refreshInCookie,
  defaultTheme: { primaryColor: '#143b70' },
  defaultLocale: 'es-PE',
  defaultCurrency: 'PEN',
};
