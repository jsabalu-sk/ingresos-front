import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { BadgeComponent, ButtonComponent } from '@shared/ui';
import { GateEmployeeResult, GateMarkType } from '../../models/gate.model';

const MARKED_LABEL: Record<GateMarkType, string> = {
  INGRESO: 'Ingreso registrado',
  SALIDA: 'Salida registrada',
};

/** Trabajador encontrado en garita: si puede marcar y el botón para registrar su marca. */
@Component({
  selector: 'app-gate-employee-result',
  imports: [BadgeComponent, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './gate-employee-result.component.html',
})
export class GateEmployeeResultComponent {
  readonly result = input.required<GateEmployeeResult>();
  /** Marca ya registrada en esta búsqueda: su tipo, o null si el backend no lo dice. undefined: sin marcar. */
  readonly marked = input<GateMarkType | null | undefined>(undefined);
  readonly register = output<void>();

  protected readonly markedLabel = computed(() => {
    const type = this.marked();
    return type ? MARKED_LABEL[type] : 'Marca registrada';
  });
}
