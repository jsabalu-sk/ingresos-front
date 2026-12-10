import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ButtonComponent, EmptyStateComponent, SkeletonComponent } from '@shared/ui';
import { EntryStagesComponent } from '../../components/entry-stages/entry-stages.component';
import { EntryTrayContext } from '../../data/entry-tray-context';

/** P-14 · Etapas de aprobación de la solicitud (GET /entry-trays/cicle). */
@Component({
  selector: 'app-entry-stages-page',
  imports: [ButtonComponent, EmptyStateComponent, SkeletonComponent, EntryStagesComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-stages.page.html',
})
export class EntryStagesPage {
  /** Estado compartido con la vista de la solicitud. */
  private readonly ctx = inject(EntryTrayContext);
  /** `entry_tray_id` de la solicitud abierta. */
  protected readonly id = this.ctx.id;

  protected readonly tray = this.ctx.tray;
  protected readonly review = this.ctx.review;
  protected readonly submit = this.ctx.submit;
  /** Etapas tal como las devuelve `entry-trays/cicle`. */
  protected readonly stages = this.review.stages;
  protected readonly stageList = computed(() => this.stages.value() ?? []);
}
