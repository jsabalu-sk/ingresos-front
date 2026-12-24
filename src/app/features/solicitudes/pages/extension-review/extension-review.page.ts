import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { errorStatus } from '@core/api/http-error';
import { AuthService } from '@core/auth/auth.service';
import { APP_PATHS } from '@core/config/app-paths';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  BreadcrumbComponent,
  ButtonComponent,
  EmptyStateComponent,
  PageTitleComponent,
  PaginatorComponent,
  SkeletonComponent,
  TabItem,
  TabsComponent,
} from '@shared/ui';
import { ExtensionListComponent } from '../../components/extension-list/extension-list.component';
import { ReviewCommentModalComponent } from '../../components/review-comment-modal/review-comment-modal.component';
import { EntryExtensionRepository } from '../../data/entry-extension.repository';
import { ENTRY_PAGE_SIZES } from '../../data/entry-list-params';
import { extensionDecisionState } from '../../data/extension-decision-state';
import {
  EXTENSION_STATUS,
  EXTENSION_STATUS_FILTERS,
  ExtensionStatus,
} from '../../models/entry-extension.model';

/** Valor de la pestaña "Todas" (TabsComponent necesita un texto no vacío). */
const ALL = 'ALL';
type StatusTab = ExtensionStatus | typeof ALL;

const TABS: readonly TabItem<StatusTab>[] = EXTENSION_STATUS_FILTERS.map((f) => ({
  value: f.value || ALL,
  label: f.label,
}));

/** P-21 · Ampliaciones de la empresa: Administración las filtra por estado y las aprueba o rechaza. */
@Component({
  selector: 'app-extension-review-page',
  imports: [
    BreadcrumbComponent,
    PageTitleComponent,
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
    PaginatorComponent,
    TabsComponent,
    ExtensionListComponent,
    ReviewCommentModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './extension-review.page.html',
})
export class ExtensionReviewPage {
  private readonly repository = inject(EntryExtensionRepository);
  private readonly auth = inject(AuthService);

  protected readonly breadcrumb = [{ label: 'Solicitudes' }];
  protected readonly tabs = TABS;
  protected readonly pageSizes = ENTRY_PAGE_SIZES;
  /** Enlace a la solicitud: la vista de Administración, que abre por `entry_request_id`. */
  protected readonly requestPath = computed(() =>
    this.auth.can('entryAdmin') ? APP_PATHS.requestAdmin : '',
  );

  protected readonly status = signal<StatusTab>(EXTENSION_STATUS.PENDING);
  protected readonly page = signal(1);
  protected readonly limit = signal<number>(ENTRY_PAGE_SIZES[1]);
  protected readonly extensions = tenantResource({
    params: () => ({ page: this.page(), limit: this.limit(), status: this.status() }),
    stream: ({ page, limit, status }) =>
      this.repository.list({ page, limit, status: status === ALL ? undefined : status }),
  });
  protected readonly items = computed(() => this.extensions.value()?.items ?? []);
  protected readonly total = computed(() => this.extensions.value()?.total ?? 0);

  /** El backend no le da permiso: reintentar no sirve. */
  protected readonly forbidden = computed(() => errorStatus(this.extensions.error()) === 403);

  protected readonly decision = extensionDecisionState(() => this.extensions.reload());

  protected selectStatus(status: StatusTab): void {
    this.status.set(status);
    this.page.set(1);
  }

  protected changePageSize(limit: number): void {
    this.limit.set(limit);
    this.page.set(1);
  }

  protected emptyMessage(): string {
    return this.status() === EXTENSION_STATUS.PENDING
      ? 'No hay ampliaciones esperando tu respuesta.'
      : 'No hay ampliaciones con este estado.';
  }
}
