import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import { TenantService } from '@core/tenant/tenant.service';

@Component({
  selector: 'app-tenant-switcher',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block min-w-0' },
  templateUrl: './tenant-switcher.component.html',
})
export class TenantSwitcherComponent {
  protected readonly tenants = inject(TenantService);
  private readonly router = inject(Router);

  protected onChange(event: Event): void {
    const id = (event.target as HTMLSelectElement).value;
    this.tenants.select(id);
    void this.router.navigateByUrl(APP_PATHS.home);
  }
}
