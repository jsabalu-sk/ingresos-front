import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { tenantResource } from '@core/tenant/tenant-resource';
import { ButtonComponent, EmptyStateComponent, SkeletonComponent } from '@shared/ui';
import { EntryHistoryComponent } from '../../components/entry-history/entry-history.component';
import { EntryHistoryRepository } from '../../data/entry-history.repository';
import { EntryTrayContext } from '../../data/entry-tray-context';

/** P-15 · Historial de la solicitud (actividad y comentarios). */
@Component({
  selector: 'app-entry-history-page',
  imports: [ButtonComponent, EmptyStateComponent, SkeletonComponent, EntryHistoryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-history.page.html',
})
export class EntryHistoryPage {
  private readonly repository = inject(EntryHistoryRepository);

  /** Estado compartido con la vista de la solicitud. */
  private readonly ctx = inject(EntryTrayContext);
  /** `entry_tray_id` de la solicitud abierta. */
  protected readonly id = this.ctx.id;

  protected readonly tray = this.ctx.tray;
  protected readonly review = this.ctx.review;
  protected readonly submit = this.ctx.submit;
  protected readonly events = tenantResource({
    params: this.review.target,
    stream: (target) => this.repository.list(target),
  });
}
