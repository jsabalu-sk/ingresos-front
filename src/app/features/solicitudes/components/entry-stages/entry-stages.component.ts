import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BadgeComponent } from '@shared/ui';
import { EntryStage, stageStatusView } from '../../models/entry-request.model';

/** Etapas del ciclo de aprobación en orden: una tarjeta por etapa (en columnas desde tablet). */
@Component({
  selector: 'app-entry-stages',
  imports: [BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './entry-stages.component.html',
})
export class EntryStagesComponent {
  readonly stages = input.required<readonly EntryStage[]>();

  protected readonly rows = computed(() =>
    this.stages().map((stage, index) => ({
      stage,
      index,
      status: stageStatusView(stage.estado),
    })),
  );
}
