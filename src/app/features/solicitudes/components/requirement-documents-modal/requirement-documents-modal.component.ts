import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  input,
  model,
  output,
} from '@angular/core';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { BadgeComponent, ModalComponent } from '@shared/ui';
import { EntryDocument, documentStatusView } from '../../models';
import { EntryDocumentActionsComponent } from '../entry-document-actions/entry-document-actions.component';

/** Todos los documentos cargados para un requisito, cada uno con su estado y sus acciones. */
@Component({
  selector: 'app-requirement-documents-modal',
  imports: [ModalComponent, BadgeComponent, EntryDocumentActionsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './requirement-documents-modal.component.html',
})
export class RequirementDocumentsModalComponent {
  readonly open = model(false);
  /** Nombre del requisito. */
  readonly subject = input('');
  readonly documents = input.required<readonly EntryDocument[]>();
  /** El solicitante puede agregar, reemplazar y quitar. */
  readonly editable = input(false, { transform: booleanAttribute });
  /** Ids de los documentos que este revisor puede evaluar. */
  readonly reviewableIds = input<ReadonlySet<string>>(new Set<string>());
  readonly evaluating = input<string | null>(null);

  readonly add = output<void>();
  readonly replace = output<EntryDocument>();
  readonly remove = output<EntryDocument>();
  readonly approve = output<EntryDocument>();
  readonly observe = output<EntryDocument>();
  readonly revert = output<EntryDocument>();

  protected readonly texts = MODAL_TEXTS.requirementDocuments;
  protected readonly items = computed(() =>
    this.documents().map((document, index) => ({
      document,
      name: document.archivo || `Documento ${index + 1}`,
      status: documentStatusView(document.estado),
      /** El último no se quita (se reemplaza); uno aprobado tampoco. */
      removable: this.documents().length > 1 && !isApproved(document),
    })),
  );
}

const isApproved = (document: EntryDocument): boolean =>
  document.estado.toUpperCase() === 'APPROVED';
