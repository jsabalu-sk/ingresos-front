import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { FormatService } from '@core/format/format.service';
import { CardComponent } from '@shared/ui';
import { EntryRequestDetail } from '../../models';

/** Datos de la solicitud: generales y proveedor, pedido o motivo. */
@Component({
  selector: 'app-entry-summary',
  imports: [CardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './entry-summary.component.html',
})
export class EntrySummaryComponent {
  protected readonly format = inject(FormatService);

  readonly request = input.required<EntryRequestDetail>();

  protected date(value: string | null): string {
    return this.format.date(value) || '—';
  }
}
