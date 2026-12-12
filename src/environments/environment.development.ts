import { AppConfig } from '@core/config/app-config.model';
import { publicEnv } from './public-env';

export const environment: AppConfig = {
  production: false,
  appName: 'ingresa (DEV)',
  // ng serve redirige /api al backend (ver proxy.conf.mjs y .env) para evitar CORS.
  apiUrl: '/api',
  apiHeaders: { 'ngrok-skip-browser-warning': 'true' },
  // Todo usa la API; solo se simula lo que aún no tiene servicio en el backend.
  useMock: false,
  mockOverrides: { accountRecovery: true, ingresos: true, entryHistory: true, entryAdmin: true },
  // Roles y permisos aún no definidos: todo visible.
  enforceRoles: false,
  tenantHeader: 'X-Tenant-Id',
  googleClientId: publicEnv.googleClientId,
  refreshInCookie: publicEnv.refreshInCookie,
  defaultTheme: { primaryColor: '#143b70' },
  defaultLocale: 'es-PE',
  defaultCurrency: 'PEN',
};
