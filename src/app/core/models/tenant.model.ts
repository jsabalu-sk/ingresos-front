import type { FeatureKey } from '@core/config/features';
import { Entity } from './common.model';

export interface TenantTheme {
  readonly primaryColor: string;
  readonly logoUrl?: string;
}

export interface TenantSettings {
  readonly currency: string;
  readonly locale: string;
  readonly features: readonly FeatureKey[];
}

export interface Tenant extends Entity {
  readonly nombre: string;
  readonly ruc?: string;
  /** `schema_name` de la empresa, si el backend lo envía. */
  readonly esquema?: string;
  readonly theme?: TenantTheme;
  readonly settings: TenantSettings;
}
