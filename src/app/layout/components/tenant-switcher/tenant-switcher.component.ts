import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import { TenantService } from '@core/tenant/tenant.service';
import { SelectComponent, toSelectOptions } from '@shared/ui';

@Component({
  selector: 'app-tenant-switcher',
  imports: [SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0' },
  templateUrl: './tenant-switcher.component.html',
})
export class TenantSwitcherComponent {
  protected readonly tenants = inject(TenantService);
  private readonly router = inject(Router);

  protected readonly tenantOptions = computed(() =>
    toSelectOptions(this.tenants.available(), (t) => t.id, (t) => t.nombre),
  );

  protected onChange(id: string): void {
    this.tenants.select(id);
    void this.router.navigateByUrl(APP_PATHS.home);
  }
}
