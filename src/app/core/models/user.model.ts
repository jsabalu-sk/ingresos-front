import type { TrayProfile } from '@core/config/profiles';
import type { Role } from '@core/config/roles';
import { Entity } from './common.model';

export interface User extends Entity {
  readonly nombre: string;
  readonly email: string;
  readonly roles: readonly Role[];
  /** Bandejas que le dan sus roles. Opcional: las sesiones guardadas antes de este campo no lo traen. */
  readonly trayProfiles?: readonly TrayProfile[];
}
