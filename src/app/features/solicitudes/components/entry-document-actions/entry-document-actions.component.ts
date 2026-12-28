import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  inject,
  input,
  output,
} from '@angular/core';
import { FileOpenerService } from '@core/files';
import { ButtonComponent, IconComponent } from '@shared/ui';
import { EntryDocument, isObservedDocument, isReviewedDocument } from '../../models';

/** Acciones de un documento cargado: ver, reemplazar y quitar (solicitante) o aprobar, observar y revertir (revisor). */
@Component({
  selector: 'app-entry-document-actions',
  imports: [ButtonComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap items-center gap-3' },
  templateUrl: './entry-document-actions.component.html',
})
export class EntryDocumentActionsComponent {
  protected readonly files = inject(FileOpenerService);

  readonly document = input.required<EntryDocument>();
  /** El solicitante puede reemplazarlo. */
  readonly editable = input(false, { transform: booleanAttribute });
  /** Se puede quitar (el requisito tiene más documentos). */
  readonly removable = input(false, { transform: booleanAttribute });
  /** El revisor puede evaluarlo. */
  readonly reviewable = input(false, { transform: booleanAttribute });
  /** Id del documento que se está evaluando. */
  readonly evaluating = input<string | null>(null);

  readonly replace = output<void>();
  readonly remove = output<void>();
  readonly approve = output<void>();
  readonly observe = output<void>();
  readonly revert = output<void>();

  protected readonly isObserved = isObservedDocument;
  protected readonly isReviewed = isReviewedDocument;
}
