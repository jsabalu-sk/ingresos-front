import type { AccessKey } from './access';
import { TenantTheme } from '@core/models';
import type { DataSource } from './data-sources';

export interface AppConfig {
  readonly production: boolean;
  readonly appName: string;
  readonly apiUrl: string;
  /** Headers fijos que se envían en toda petición al backend. */
  readonly apiHeaders?: Readonly<Record<string, string>>;
  /** Valor por defecto: usar repositorios simulados. */
  readonly useMock: boolean;
  /** Excepciones por fuente de datos (true = simulado, false = API real). */
  readonly mockOverrides?: Readonly<Partial<Record<DataSource, boolean>>>;
  /** Funciones ocultas en este entorno (menú y rutas) porque su servicio aún no existe. */
  readonly unavailable?: readonly AccessKey[];
  /** false = sin roles ni permisos: todo el menú y todas las rutas están disponibles (hasta que el backend envíe roles). */
  readonly enforceRoles: boolean;
  readonly tenantHeader: string;
  /** Client ID OAuth de Google (público; viene de GOOGLE_CLIENT_ID en .env). */
  readonly googleClientId: string;
  /** true = refresh token en cookie httpOnly (lo maneja el navegador); false = viaja en el JSON (REFRESH_IN_COOKIE). */
  readonly refreshInCookie: boolean;
  readonly defaultTheme: TenantTheme;
  readonly defaultLocale: string;
  readonly defaultCurrency: string;
}
