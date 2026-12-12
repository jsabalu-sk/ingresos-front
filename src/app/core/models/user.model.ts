import type { TrayProfile } from '@core/config/profiles';
import type { Role } from '@core/config/roles';
import { Entity } from './common.model';

export interface User extends Entity {
  readonly nombre: string;
  readonly email: string;
  readonly roles: readonly Role[];
  /** Nombres de rol tal como llegan del backend (`rol_nombre`), para mostrarlos. Opcional: sesiones antiguas. */
  readonly roleNames?: readonly string[];
  /** Bandejas que le dan sus roles. Opcional: las sesiones guardadas antes de este campo no lo traen. */
  readonly trayProfiles?: readonly TrayProfile[];
}
