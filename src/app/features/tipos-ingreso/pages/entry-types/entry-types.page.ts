import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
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
  private readonly auth = inject(AuthService);
  /** Solo datos locales: documentos y motivos se ven (y piden al backend) al editar cada tipo. */
  protected readonly catalog = inject(EntryTypeCatalog);

  protected readonly company = computed(() => this.tenants.current()?.nombre ?? '');
  protected readonly sections = ENTRY_SECTIONS;
  protected readonly profileLabel = trayProfileLabel;

  /** Ruta del editor por segmentos: el router codifica los espacios y tildes del `type_entry` (no hacerlo aquí). */
  protected editLink(type: EntryTypeConfig): readonly string[] {
    return [APP_PATHS.settingsRequestTypes, type.value];
  }

  /** Reglas por motivo y sede (ocultas en producción hasta que haya servicio). */
  protected readonly canEditRules = computed(() => this.auth.can('entryRules'));
}
