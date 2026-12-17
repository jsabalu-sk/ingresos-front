import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { APP_PATHS } from '@core/config/app-paths';
import { tenantResource } from '@core/tenant/tenant-resource';
import {
  BreadcrumbComponent,
  ButtonComponent,
  EmptyStateComponent,
  PageTitleComponent,
  PaginatorComponent,
  SkeletonComponent,
} from '@shared/ui';
import { EntryListComponent } from '../../components/entry-list/entry-list.component';
import { EntryAdminRepository } from '../../data/entry-admin.repository';
import { ENTRY_PAGE_SIZES, entryListParams } from '../../data/entry-list-params';

/** Administración · todas las solicitudes de la empresa, sin perfil de bandeja. */
@Component({
  selector: 'app-entry-admin-list-page',
  imports: [
    BreadcrumbComponent,
    PageTitleComponent,
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
    PaginatorComponent,
    EntryListComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-admin-list.page.html',
})
export class EntryAdminListPage {
  private readonly repository = inject(EntryAdminRepository);

  protected readonly breadcrumb = [{ label: 'Administración' }];
  protected readonly detailPath = APP_PATHS.requestAdmin;
  protected readonly pageSizes = ENTRY_PAGE_SIZES;

  protected readonly list = entryListParams();
  protected readonly query = this.list.query;
  protected readonly entries = tenantResource({
    params: () => this.query(),
    stream: (query) => this.repository.list(query),
  });
  protected readonly rows = computed(() => this.entries.value()?.items ?? []);
  protected readonly total = computed(() => this.entries.value()?.total ?? 0);
}
