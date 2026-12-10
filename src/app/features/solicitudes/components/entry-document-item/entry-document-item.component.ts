import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { FileOpenerService } from '@core/files';
import { BadgeComponent, ButtonComponent } from '@shared/ui';
import { EntryDocument, documentStatusView } from '../../models/entry-request.model';

/** Fila de un documento cargado: nombre, archivo, estado y "Ver archivo". */
@Component({
  selector: 'app-entry-document-item',
  imports: [BadgeComponent, ButtonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap items-center justify-between gap-3' },
  templateUrl: './entry-document-item.component.html',
})
export class EntryDocumentItemComponent {
  protected readonly files = inject(FileOpenerService);

  readonly document = input.required<EntryDocument>();
  /** Nombre a mostrar (ej. el del requisito); por defecto el tipo del documento. */
  readonly label = input<string>();

  protected readonly status = computed(() => documentStatusView(this.document().estado));
  protected readonly title = computed(
    () => this.label() || this.document().tipo || this.document().categoria || 'Documento',
  );
}
