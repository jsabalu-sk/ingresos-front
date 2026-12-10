import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { APP_CONFIG } from '@core/config/app-config.token';
import { DATA_SOURCES } from '@core/config/data-sources';
import { usesMock } from '@core/data/provide-repository';
import { FormatService } from '@core/format/format.service';
import { EntryHistoryEvent } from '../../models/entry-request.model';

/** Línea de tiempo de la solicitud: acción, usuario · fecha y hora, y comentario si existe. */
@Component({
  selector: 'app-entry-history',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './entry-history.component.html',
})
export class EntryHistoryComponent {
  private readonly format = inject(FormatService);

  readonly events = input.required<readonly EntryHistoryEvent[]>();

  /** Sin servicio todavía: avisa que son datos de ejemplo. */
  protected readonly simulated = usesMock(inject(APP_CONFIG), DATA_SOURCES.ENTRY_HISTORY);

  /** "Usuario · fecha hora", sin los datos que falten. */
  protected meta(event: EntryHistoryEvent): string {
    return [event.usuario, this.format.dateTime(event.fecha)].filter(Boolean).join(' · ');
  }
}
