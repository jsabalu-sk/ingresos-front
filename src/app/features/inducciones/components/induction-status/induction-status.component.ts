import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { BadgeColor, BadgeComponent } from '@shared/ui';
import { InductionStatus } from '../../models/induction.model';

const STATUS_VIEW: Readonly<Record<InductionStatus, { label: string; color: BadgeColor }>> = {
  pendiente: { label: 'Pendiente', color: 'warning' },
  en_progreso: { label: 'En progreso', color: 'info' },
  aprobado: { label: 'Aprobado', color: 'success' },
  desaprobado: { label: 'Desaprobado', color: 'danger' },
};

/** Etiqueta del estado del ciclo de una inducción. */
@Component({
  selector: 'app-induction-status',
  imports: [BadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex' },
  templateUrl: './induction-status.component.html',
})
export class InductionStatusComponent {
  readonly status = input.required<InductionStatus>();

  protected readonly view = computed(() => STATUS_VIEW[this.status()]);
}
