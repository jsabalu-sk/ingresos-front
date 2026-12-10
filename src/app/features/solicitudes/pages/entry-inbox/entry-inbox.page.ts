import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { ActiveProfileService } from '@core/auth/active-profile.service';
import { AuthService } from '@core/auth/auth.service';
import { APP_PATHS } from '@core/config/app-paths';
import {
  DEFAULT_TRAY_PROFILE,
  TRAY_PROFILES,
  TrayProfile,
  isTrayProfile,
} from '@core/config/profiles';
import { FormatService } from '@core/format/format.service';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  BadgeComponent,
  BreadcrumbComponent,
  ButtonComponent,
  EmptyStateComponent,
  PageTitleComponent,
  PaginatorComponent,
  SkeletonComponent,
  TabsComponent,
} from '@shared/ui';
import { EntryRequestRepository } from '../../data/entry-request.repository';
import { EntryTrayQuery, entryStatusView } from '../../models/entry-request.model';

const PAGE_SIZES = [5, 10, 20] as const;
const DEFAULT_PAGE_SIZE = 5;

/** Nombres de los query params: guardan la vista para volver desde el detalle. */
const QP = {
  profile: 'perfil',
  page: 'pagina',
  limit: 'limite',
  order: 'pedido',
  document: 'documento',
} as const;

@Component({
  selector: 'app-entry-inbox-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    BreadcrumbComponent,
    PageTitleComponent,
    ButtonComponent,
    BadgeComponent,
    EmptyStateComponent,
    SkeletonComponent,
    TabsComponent,
    PaginatorComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-inbox.page.html',
})
export class EntryInboxPage {
  private readonly repository = inject(EntryRequestRepository);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly activeProfile = inject(ActiveProfileService);
  private readonly format = inject(FormatService);
  private readonly auth = inject(AuthService);

  protected readonly paths = APP_PATHS;
  /** El Proveedor no crea solicitudes (`HIDDEN_FOR.newRequest`). */
  protected readonly canCreate = computed(() => this.auth.can('newRequest'));
  protected readonly breadcrumb = [{ label: 'Solicitudes de ingreso' }];
  /** Solo las pestañas de las bandejas que dan los roles del usuario. */
  protected readonly profiles = computed(() =>
    TRAY_PROFILES.filter((p) => this.activeProfile.allows(p.value)),
  );
  protected readonly pageSizes = PAGE_SIZES;
  protected readonly statusView = entryStatusView;

  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  protected readonly query = computed<EntryTrayQuery>(() => {
    const p = this.params();
    const profile = p.get(QP.profile);
    const page = Number(p.get(QP.page));
    const limit = Number(p.get(QP.limit));
    return {
      profile:
        isTrayProfile(profile) && this.activeProfile.allows(profile)
          ? profile
          : this.activeProfile.profile(),
      page: Number.isInteger(page) && page > 0 ? page : 1,
      limit: (PAGE_SIZES as readonly number[]).includes(limit) ? limit : DEFAULT_PAGE_SIZE,
      orderNumber: p.get(QP.order) ?? undefined,
      providerDocument: p.get(QP.document) ?? undefined,
    };
  });

  protected readonly hasFilters = computed(
    () => !!this.query().orderNumber || !!this.query().providerDocument,
  );
  protected readonly isResponsible = computed(() => this.query().profile === DEFAULT_TRAY_PROFILE);

  protected readonly trays = tenantResource({
    params: () => this.query(),
    stream: (query) => this.repository.list(query),
  });
  protected readonly rows = computed(() => this.trays.value()?.items ?? []);
  protected readonly total = computed(() => this.trays.value()?.total ?? 0);

  protected readonly filters = inject(NonNullableFormBuilder).group({
    pedido: [''],
    documento: [''],
  });

  constructor() {
    // El perfil de la URL pasa a ser el perfil activo (menú lateral) y los filtros reflejan la URL.
    effect(() => {
      const { profile, orderNumber, providerDocument } = this.query();
      if (isTrayProfile(profile) && profile !== this.activeProfile.profile())
        this.activeProfile.set(profile);
      this.filters.setValue(
        { pedido: orderNumber ?? '', documento: providerDocument ?? '' },
        { emitEvent: false },
      );
    });
  }

  /** Perfil elegido en el selector móvil (ignora valores desconocidos). */
  protected selectProfileValue(value: string): void {
    if (isTrayProfile(value)) this.selectProfile(value);
  }

  protected selectProfile(profile: TrayProfile): void {
    this.activeProfile.set(profile);
    this.navigate({ [QP.profile]: profile, [QP.page]: 1 });
  }

  protected applyFilters(): void {
    const { pedido, documento } = this.filters.getRawValue();
    this.navigate({
      [QP.order]: pedido.trim() || null,
      [QP.document]: documento.trim() || null,
      [QP.page]: 1,
    });
  }

  protected clearFilters(): void {
    this.filters.reset({ pedido: '', documento: '' });
    this.navigate({ [QP.order]: null, [QP.document]: null, [QP.page]: 1 });
  }

  protected changePage(page: number): void {
    this.navigate({ [QP.page]: page });
  }

  protected changePageSize(limit: number): void {
    this.navigate({ [QP.limit]: limit, [QP.page]: 1 });
  }

  /** Deja solo dígitos en el documento del proveedor. */
  protected onlyDigits(event: Event): void {
    const input = event.target as HTMLInputElement;
    const digits = input.value.replace(/\D/g, '');
    if (digits !== input.value) this.filters.controls.documento.setValue(digits);
  }

  protected date(value: string | null): string {
    return this.format.date(value) || '—';
  }

  private navigate(changes: Params): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { [QP.profile]: this.query().profile, ...changes },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }
}
