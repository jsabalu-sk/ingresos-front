import { Injectable, computed, inject } from '@angular/core';
import { AuthService } from '@core/auth/auth.service';
import { AccessKey } from '@core/config/access';
import { FeatureKey } from '@core/config/features';
import { Role } from '@core/config/roles';
import { TenantService } from '@core/tenant/tenant.service';
import { NavSection } from './nav-item.model';
import { NAV_SECTIONS } from './navigation.config';

interface Restricted {
  readonly feature?: FeatureKey;
  readonly roles?: readonly Role[];
  readonly access?: AccessKey;
}

@Injectable({ providedIn: 'root' })
export class NavigationService {
  private readonly auth = inject(AuthService);
  private readonly tenants = inject(TenantService);

  /** Secciones del menú visibles para el usuario y la empresa activa (sin secciones vacías). */
  readonly sections = computed<readonly NavSection[]>(() => {
    this.tenants.current();
    this.auth.user();
    return NAV_SECTIONS.filter((section) => this.isVisible(section))
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => this.isVisible(item)),
      }))
      .filter((section) => section.items.length > 0);
  });

  private isVisible(entry: Restricted): boolean {
    const featureOk = !entry.feature || this.tenants.hasFeature(entry.feature);
    const roleOk = !entry.roles || this.auth.hasRole(...entry.roles);
    const accessOk = !entry.access || this.auth.can(entry.access);
    return featureOk && roleOk && accessOk;
  }
}
