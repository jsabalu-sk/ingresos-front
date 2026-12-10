import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { InductionStatus } from '../../models/induction.model';

const STATUS_VIEW: Readonly<Record<InductionStatus, { label: string; classes: string }>> = {
  // Pendiente: valores exactos de Figma. Los otros estados no se pudieron leer de Figma (límite del plan).
  pendiente: { label: 'Pendiente', classes: 'bg-option-icon text-primary' },
  en_progreso: { label: 'En progreso', classes: 'bg-amber-50 text-amber-700' },
  aprobado: { label: 'Aprobado', classes: 'bg-emerald-50 text-emerald-700' },
  desaprobado: { label: 'Desaprobado', classes: 'bg-red-50 text-red-700' },
};

/** Etiqueta del estado del ciclo de una inducción. */
@Component({
  selector: 'app-induction-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'classes()' },
  templateUrl: './induction-status.component.html',
})
export class InductionStatusComponent {
  readonly status = input.required<InductionStatus>();

  protected readonly view = computed(() => STATUS_VIEW[this.status()]);
  protected readonly classes = computed(
    () =>
      `inline-flex rounded-[20px] px-3 py-1.5 text-xs leading-[1.45] font-semibold whitespace-nowrap ${this.view().classes}`,
  );
}
