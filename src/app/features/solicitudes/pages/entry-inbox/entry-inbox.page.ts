import {
  ChangeDetectionStrategy,
  Component,
  Signal,
  computed,
  effect,
  inject,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ActiveProfileService } from '@core/auth/active-profile.service';
import { AuthService } from '@core/auth/auth.service';
import { APP_PATHS } from '@core/config/app-paths';
import { DEFAULT_TRAY_PROFILE, isTrayProfile } from '@core/config/profiles';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  BreadcrumbComponent,
  ButtonComponent,
  EmptyStateComponent,
  PageTitleComponent,
  PaginatorComponent,
  SelectComponent,
  SkeletonComponent,
  TabsComponent,
} from '@shared/ui';
import { EntryFiltersComponent } from '../../components/entry-filters/entry-filters.component';
import { EntryListComponent } from '../../components/entry-list/entry-list.component';
import { ENTRY_PAGE_SIZES, entryListParams } from '../../data/entry-list-params';
import { EntryRequestRepository } from '../../data/entry-request.repository';
import { EntryTrayQuery } from '../../models/entry-request.model';

/** Query param del perfil de bandeja. */
const PROFILE_PARAM = 'perfil';

@Component({
  selector: 'app-entry-inbox-page',
  imports: [
    RouterLink,
    BreadcrumbComponent,
    PageTitleComponent,
    ButtonComponent,
    EmptyStateComponent,
    EntryFiltersComponent,
    EntryListComponent,
    SkeletonComponent,
    TabsComponent,
    PaginatorComponent,
    SelectComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-inbox.page.html',
})
export class EntryInboxPage {
  private readonly repository = inject(EntryRequestRepository);
  private readonly activeProfile = inject(ActiveProfileService);
  private readonly auth = inject(AuthService);

  protected readonly paths = APP_PATHS;
  /** El Proveedor no crea solicitudes (`HIDDEN_FOR.newRequest`). */
  protected readonly canCreate = computed(() => this.auth.can('newRequest'));
  protected readonly breadcrumb = [{ label: 'Solicitudes de ingreso' }];
  /** Solo las pestañas de las bandejas que dan los roles del usuario. */
  protected readonly profiles = this.activeProfile.options;
  protected readonly pageSizes = ENTRY_PAGE_SIZES;

  /** Página y filtros en la URL; el perfil se envía siempre para poder volver a la misma bandeja. */
  protected readonly list = entryListParams(() => ({ [PROFILE_PARAM]: this.query().profile }));

  protected readonly query: Signal<EntryTrayQuery> = computed(() => {
    const profile = this.list.params().get(PROFILE_PARAM);
    return {
      ...this.list.query(),
      profile:
        isTrayProfile(profile) && this.activeProfile.allows(profile)
          ? profile
          : this.activeProfile.profile(),
    };
  });
  protected readonly isResponsible = computed(() => this.query().profile === DEFAULT_TRAY_PROFILE);

  protected readonly trays = tenantResource({
    params: () => this.query(),
    stream: (query) => this.repository.list(query),
  });
  protected readonly rows = computed(() => this.trays.value()?.items ?? []);
  protected readonly total = computed(() => this.trays.value()?.total ?? 0);

  constructor() {
    // El perfil de la URL pasa a ser el perfil activo (menú lateral).
    effect(() => {
      const { profile } = this.query();
      if (isTrayProfile(profile) && profile !== this.activeProfile.profile())
        this.activeProfile.set(profile);
    });
  }

  /** Perfil elegido en las pestañas o en el selector móvil (ignora valores desconocidos). */
  protected selectProfileValue(value: string): void {
    if (!isTrayProfile(value)) return;
    this.activeProfile.set(value);
    this.list.change({ [PROFILE_PARAM]: value });
  }
}
