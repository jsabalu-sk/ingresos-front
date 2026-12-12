import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormatService } from '@core/format/format.service';
import { BadgeComponent, ButtonComponent } from '@shared/ui';
import { EntryTray, entryStatusView } from '../../models/entry-request.model';

/** Lista de solicitudes (tarjetas en móvil, tabla desde sm) con enlace al detalle. */
@Component({
  selector: 'app-entry-list',
  imports: [RouterLink, BadgeComponent, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './entry-list.component.html',
})
export class EntryListComponent {
  private readonly format = inject(FormatService);

  readonly rows = input.required<readonly EntryTray[]>();
  /** Ruta del detalle, sin el id. */
  readonly basePath = input('/solicitudes');

  protected readonly statusView = entryStatusView;

  protected date(value: string | null): string {
    return this.format.date(value) || '—';
  }
}
