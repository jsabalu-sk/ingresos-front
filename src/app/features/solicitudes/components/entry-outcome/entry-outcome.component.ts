import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { OutcomeView } from '../../models';

/** Observación lista para mostrar: qué se observó, quién y cuándo, y el comentario. */
export interface OutcomeObservation {
  readonly label: string;
  readonly meta: string;
  readonly comentario: string;
}

/** Resultado de la solicitud (Enviada, Aprobada, Observada, Corregida, Rechazada, Vencida); acciones por proyección. */
@Component({
  selector: 'app-entry-outcome',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './entry-outcome.component.html',
})
export class EntryOutcomeComponent {
  readonly outcome = input.required<OutcomeView>();
  readonly observations = input<readonly OutcomeObservation[]>([]);

  protected readonly titleColor = {
    slate: 'text-ink',
    info: 'text-brand-deep',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-danger',
  } as const;
}
