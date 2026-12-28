import { AppConfig } from '@core/config/app-config.model';
import { publicEnv } from './public-env';

export const environment: AppConfig = {
  production: false,
  appName: 'ingresa (DEV)',
  // ng serve redirige /api al backend (ver proxy.conf.mjs y .env) para evitar CORS.
  apiUrl: '/api',
  apiHeaders: { 'ngrok-skip-browser-warning': 'true' },
  // Todo usa la API; solo se simula lo que aún no tiene servicio en el backend.
  // Los roles deciden qué ve y usa cada persona.
  enforceRoles: true,
  tenantHeader: 'X-Tenant-Id',
  googleClientId: publicEnv.googleClientId,
  refreshInCookie: publicEnv.refreshInCookie,
  defaultTheme: { primaryColor: '#1e5f8e' },
  defaultLocale: 'es-PE',
  defaultCurrency: 'PEN',
};
