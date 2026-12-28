import { AccessKey } from '@core/config/access';
import { AppPath } from '@core/config/app-paths';
import { FeatureKey } from '@core/config/features';
import { Role } from '@core/config/roles';
import { IconName } from '@shared/ui';

export interface NavItem {
  readonly label: string;
  readonly icon: IconName;
  readonly route: AppPath;
  /** Marca la opción activa solo con la ruta exacta. */
  readonly exact?: boolean;
  readonly feature?: FeatureKey;
  readonly roles?: readonly Role[];
  /** Función que algunos perfiles no ven (`HIDDEN_FOR`). */
  readonly access?: AccessKey;
}

export interface NavSection {
  /** Sin título: las opciones se muestran sueltas (p. ej. Inicio). */
  readonly label?: string;
  readonly route?: AppPath;
  readonly items: readonly NavItem[];
  readonly roles?: readonly Role[];
  readonly access?: AccessKey;
}
