import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import { trayProfileLabel } from '@core/config/profiles';
import { ENTRY_SECTIONS, EntryTypeCatalog, EntryTypeConfig } from '@core/entry-types';
import { TenantService } from '@core/tenant/tenant.service';
import {
  BadgeComponent,
  ButtonComponent,
  EmptyStateComponent,
  PageTitleComponent,
  SkeletonComponent,
} from '@shared/ui';

/** P-13 · Tipos de ingreso de la empresa (lista). */
@Component({
  selector: 'app-entry-types-page',
  imports: [
    RouterLink,
    BadgeComponent,
    ButtonComponent,
    EmptyStateComponent,
    PageTitleComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  templateUrl: './entry-types.page.html',
})
export class EntryTypesPage {
  private readonly tenants = inject(TenantService);
  protected readonly catalog = inject(EntryTypeCatalog);

  protected readonly company = computed(() => this.tenants.current()?.nombre ?? '');
  protected readonly sections = ENTRY_SECTIONS;
  protected readonly profileLabel = trayProfileLabel;

  /** Ruta del editor; el `type_entry` lleva espacios y tildes. */
  protected editLink(type: EntryTypeConfig): string {
    return `${APP_PATHS.settingsRequestTypes}/${encodeURIComponent(type.value)}`;
  }

  protected count(n: number, one: string, many: string): string {
    return `${n} ${n === 1 ? one : many}`;
  }
}
