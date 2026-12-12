import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { DATA_SOURCES } from '@core/config/data-sources';
import { FormatService } from '@core/format/format.service';
import { EntryHistoryEvent } from '../../models/entry-request.model';
import { SampleDataNoteComponent } from '../sample-data-note/sample-data-note.component';

/** Línea de tiempo de la solicitud: acción, usuario · fecha y hora, y comentario si existe. */
@Component({
  selector: 'app-entry-history',
  imports: [SampleDataNoteComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './entry-history.component.html',
})
export class EntryHistoryComponent {
  private readonly format = inject(FormatService);

  readonly events = input.required<readonly EntryHistoryEvent[]>();

  /** Sin servicio todavía: avisa que son datos de ejemplo. */
  protected readonly source = DATA_SOURCES.ENTRY_HISTORY;

  /** "Usuario · fecha hora", sin los datos que falten. */
  protected meta(event: EntryHistoryEvent): string {
    return [event.usuario, this.format.dateTime(event.fecha)].filter(Boolean).join(' · ');
  }
}
