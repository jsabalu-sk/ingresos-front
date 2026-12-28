import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  inject,
  input,
  output,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { FileOpenerService } from '@core/files';
import { FormatService } from '@core/format/format.service';
import { BadgeComponent, ButtonComponent, IconComponent } from '@shared/ui';
import {
  EntryExtension,
  ExtensionDecision,
  extensionStatusView,
  isPendingExtension,
} from '../../models/entry-extension.model';

/** Lista de ampliaciones: fechas, motivo, documentos, revisión y, si se puede, Aprobar / Rechazar. */
@Component({
  selector: 'app-extension-list',
  imports: [RouterLink, BadgeComponent, ButtonComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './extension-list.component.html',
})
export class ExtensionListComponent {
  private readonly format = inject(FormatService);
  protected readonly opener = inject(FileOpenerService);

  readonly extensions = input.required<readonly EntryExtension[]>();
  /** Ruta base para el enlace a la solicitud (la lista general); vacía = no se muestra. */
  readonly requestPath = input('');
  readonly canDecide = input(false, { transform: booleanAttribute });
  /** Ampliación con la decisión en curso. */
  readonly busyId = input<string | null>(null);
  readonly decide = output<{ extension: EntryExtension; decision: ExtensionDecision }>();

  protected readonly statusView = extensionStatusView;
  protected readonly isPending = isPendingExtension;

  protected date(value: string | null): string {
    return this.format.date(value) || '—';
  }

  protected dateTime(value: string | null): string {
    return this.format.dateTime(value) || '—';
  }
}
