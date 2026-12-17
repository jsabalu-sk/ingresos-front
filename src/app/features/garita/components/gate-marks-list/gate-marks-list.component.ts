import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { FormatService } from '@core/format/format.service';
import { fullName } from '@core/people';
import {
  BadgeComponent,
  ButtonComponent,
  EmptyStateComponent,
  SkeletonComponent,
} from '@shared/ui';
import { GateMark, GateMarkType } from '../../models/gate.model';

const MARK_TYPE_LABEL: Record<GateMarkType, string> = { INGRESO: 'Ingreso', SALIDA: 'Salida' };

/** Marcas (ingreso y salida) registradas en garita. */
@Component({
  selector: 'app-gate-marks-list',
  imports: [BadgeComponent, ButtonComponent, EmptyStateComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './gate-marks-list.component.html',
})
export class GateMarksListComponent {
  readonly marks = input<readonly GateMark[] | undefined>();
  readonly loading = input(false);
  readonly failed = input(false);
  /** Columna Solicitud: los trabajadores marcan sin solicitud. */
  readonly showEntry = input(true);
  readonly emptyMessage = input('Aquí aparecerán los ingresos registrados en garita.');
  readonly reload = output<void>();

  protected readonly format = inject(FormatService);
  protected readonly fullName = fullName;
  protected readonly markTypeLabel = MARK_TYPE_LABEL;
}
