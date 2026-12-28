import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ActiveProfileService } from '@core/auth/active-profile.service';
import { AuthService } from '@core/auth/auth.service';
import { APP_PATHS } from '@core/config/app-paths';
import { DEFAULT_TRAY_PROFILE } from '@core/config/profiles';
import { entryStatusView } from '@core/entries';
import { FormatService } from '@core/format/format.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  BadgeComponent,
  ButtonComponent,
  EmptyStateComponent,
  IconComponent,
  SelectComponent,
  SkeletonComponent,
} from '@shared/ui';
import { DashboardRepository } from './data/dashboard.repository';
import { homeIndicators } from './home-summary';

/** Cuántas de las más recientes se listan. */
const LATEST_COUNT = 5;

/** P-01 · Inicio: indicadores y últimas solicitudes del perfil de bandeja activo. */
@Component({
  selector: 'app-dashboard-page',
  imports: [
    RouterLink,
    BadgeComponent,
    ButtonComponent,
    EmptyStateComponent,
    IconComponent,
    SelectComponent,
    SkeletonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './dashboard.page.html',
})
export class DashboardPage {
  private readonly repository = inject(DashboardRepository);
  private readonly format = inject(FormatService);
  protected readonly auth = inject(AuthService);
  protected readonly activeProfile = inject(ActiveProfileService);

  protected readonly paths = APP_PATHS;
  protected readonly statusView = entryStatusView;
  /** Solo el Responsable crea solicitudes desde Inicio, y nunca un usuario que solo es Proveedor. */
  protected readonly isResponsible = computed(
    () => this.activeProfile.profile() === DEFAULT_TRAY_PROFILE && this.auth.can('newRequest'),
  );

  /** Conteos (`stack`) y últimas solicitudes (`last-entries`) del perfil activo. */
  protected readonly trays = tenantResource({
    params: () => (this.activeProfile.hasTrays() ? this.activeProfile.profile() : undefined),
    stream: (profile) =>
      forkJoin({
        summary: this.repository.summary(profile),
        latest: this.repository.latest(profile),
      }),
  });

  protected readonly total = computed(() => this.trays.value()?.summary.total ?? 0);
  protected readonly indicators = computed(() => {
    const summary = this.trays.value()?.summary;
    return summary ? homeIndicators(summary) : [];
  });
  protected readonly latest = computed(() =>
    (this.trays.value()?.latest ?? []).slice(0, LATEST_COUNT),
  );

  protected date(value: string | null): string {
    return this.format.date(value) || '—';
  }
}
