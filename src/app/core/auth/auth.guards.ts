import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AccessKey } from '@core/config/access';
import { APP_PATHS } from '@core/config/app-paths';
import { FeatureKey } from '@core/config/features';
import { Role } from '@core/config/roles';
import { CompanyService } from '@core/tenant/company.service';
import { TenantService } from '@core/tenant/tenant.service';
import { ActiveProfileService } from './active-profile.service';
import { AuthService } from './auth.service';

/** Permite el paso solo con sesión iniciada. */
export const authGuard: CanActivateFn = () =>
  inject(AuthService).isAuthenticated() || inject(Router).parseUrl(APP_PATHS.searchTenant);

/** Permite el paso solo sin sesión. */
export const guestGuard: CanActivateFn = () =>
  !inject(AuthService).isAuthenticated() || inject(Router).parseUrl(APP_PATHS.home);

/** Permite el paso solo con una empresa activa; si no hay, toma la primera o cierra la sesión. */
export const tenantGuard: CanActivateFn = () => {
  const tenants = inject(TenantService);
  if (tenants.hasTenant()) return true;
  const first = tenants.available()[0];
  if (first) {
    tenants.select(first.id);
    return true;
  }
  inject(AuthService).endSession();
  return inject(Router).parseUrl(APP_PATHS.searchTenant);
};

/** Permite el paso solo si ya se eligió una empresa en la pantalla 02. */
export const companySelectedGuard: CanActivateFn = () =>
  inject(CompanyService).selected() !== null || inject(Router).parseUrl(APP_PATHS.searchTenant);

/** Permite el paso solo a usuarios con alguno de los roles indicados. */
export const roleGuard =
  (...roles: Role[]): CanActivateFn =>
  () =>
    inject(AuthService).hasRole(...roles) || inject(Router).parseUrl(APP_PATHS.home);

/** Permite el paso solo si el perfil del usuario puede usar la función (`HIDDEN_FOR`). */
export const accessGuard =
  (access: AccessKey): CanActivateFn =>
  () =>
    inject(AuthService).can(access) || inject(Router).parseUrl(APP_PATHS.home);

/** Permite abrir la Bandeja solo si el usuario puede ver solicitudes y tiene alguna bandeja. */
export const traysGuard: CanActivateFn = () =>
  (inject(AuthService).can('requests') && inject(ActiveProfileService).hasTrays()) ||
  inject(Router).parseUrl(APP_PATHS.home);

/** Permite el paso solo si la empresa activa tiene el módulo habilitado. */
export const featureGuard =
  (feature: FeatureKey): CanActivateFn =>
  () =>
    inject(TenantService).hasFeature(feature) || inject(Router).parseUrl(APP_PATHS.home);
