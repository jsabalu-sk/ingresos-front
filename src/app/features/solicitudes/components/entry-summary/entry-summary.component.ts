import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { FormatService } from '@core/format/format.service';
import { EntryRequestDetail } from '../../models/entry-request.model';

/** Datos de la solicitud: generales y proveedor, pedido o motivo. */
@Component({
  selector: 'app-entry-summary',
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
