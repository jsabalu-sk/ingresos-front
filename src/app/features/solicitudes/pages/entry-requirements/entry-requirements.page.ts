import { isInReviewStatus } from '@core/entries';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, map, of, switchMap } from 'rxjs';
import { AuthService } from '@core/auth/auth.service';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { FileOpenerService, StoredFile } from '@core/files';
import { FormatService } from '@core/format/format.service';
import { ApiError } from '@core/models';
import { ToastService } from '@core/services/toast.service';
import {
  BadgeComponent,
  ButtonComponent,
  EmptyStateComponent,
  ProgressBarComponent,
  SkeletonComponent,
} from '@shared/ui';
import { EntryDocumentItemComponent } from '../../components/entry-document-item/entry-document-item.component';
import {
  EntryOutcomeComponent,
  OutcomeObservation,
} from '../../components/entry-outcome/entry-outcome.component';
import { EntrySubmitComponent } from '../../components/entry-submit/entry-submit.component';
import { ReviewCommentModalComponent } from '../../components/review-comment-modal/review-comment-modal.component';
import { UploadDocumentModalComponent } from '../../components/upload-document-modal/upload-document-modal.component';
import { EntryTrayContext } from '../../data/entry-tray-context';
import { EntryRequestRepository } from '../../data/entry-request.repository';
import { RequirementRow } from '../../data/entry-requirements-progress';
import {
  DOCUMENT_EVALUATION,
  EntryDocument,
  EntryRequirement,
  OutcomeView,
  entryStatusView,
  isObservedDocument,
  isReviewedDocument,
  requestOutcome,
  reviewsDocument,
} from '../../models/entry-request.model';

/**
 * P-09 · Requisitos (cargar, reemplazar, enviar) y P-13 · Revisión (aprobar u observar documentos y decidir)
 * según el perfil de la bandeja. Aprobar/observar documentos es real; envío, decisión y comentarios se simulan.
 */
@Component({
  selector: 'app-entry-requirements-page',
  imports: [
    RouterLink,
    ButtonComponent,
    BadgeComponent,
    ProgressBarComponent,
    SkeletonComponent,
    EmptyStateComponent,
    EntryDocumentItemComponent,
    EntryOutcomeComponent,
    EntrySubmitComponent,
    ReviewCommentModalComponent,
    UploadDocumentModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-requirements.page.html',
})
export class EntryRequirementsPage {
  private readonly toast = inject(ToastService);
  private readonly format = inject(FormatService);
  private readonly requests = inject(EntryRequestRepository);
  protected readonly files = inject(FileOpenerService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** El Proveedor no crea solicitudes (`HIDDEN_FOR.newRequest`). */
  private readonly auth = inject(AuthService);
  protected readonly canCreate = computed(() => this.auth.can('newRequest'));

  /** Estado compartido con la vista de la solicitud. */
  private readonly ctx = inject(EntryTrayContext);
  /** `entry_tray_id` de la solicitud abierta. */
  protected readonly id = this.ctx.id;

  protected readonly modals = MODAL_TEXTS;
  protected readonly isObserved = isObservedDocument;
  protected readonly isReviewed = isReviewedDocument;
  protected readonly tray = this.ctx.tray;
  protected readonly progress = this.ctx.progress;
  protected readonly review = this.ctx.review;

  /** Personas: cuentan para enviar (solicitante) y para aprobar (revisor). */
  protected readonly peopleState = this.ctx.people;
  /** Aprobar / Observar solicitud (cabecera). */
  protected readonly decision = this.ctx.decision;
  /** Listo para enviar: requisitos obligatorios y requisitos de todas las personas. */
  protected readonly ready = computed(
    () => this.progress.allRequiredDone() && this.peopleState.allLoaded(),
  );

  // ----- Estado de la revisión -----

  /** Observaciones de la solicitud completa (sin documento). */
  private readonly requestObservations = computed(
    () => this.review.observations().filter((o) => !o.documentId).length,
  );
  protected readonly outcome = computed<OutcomeView | null>(() => {
    const result = requestOutcome(
      this.review.estado(),
      this.progress.observed() + this.requestObservations(),
    );
    // "Enviada" solo repetiría la etiqueta de estado de la cabecera: no se muestra.
    if (isInReviewStatus(this.review.estado()) && !this.tray.isApprover()) return null;
    if (!this.tray.isApprover() || this.review.closed() || this.review.observed()) return result;
    // Revisor con su etapa aprobada mientras las demás siguen revisando.
    return this.review.myDecision() === 'APPROVED'
      ? {
          title: 'Etapa aprobada',
          message: `Aprobaste la etapa ${this.review.myStage()}. Falta la aprobación de las demás etapas.`,
          color: 'success',
        }
      : null;
  });
  protected readonly isObservedRequest = computed(
    () => this.review.estado().toUpperCase() === 'OBSERVED',
  );
  /** El revisor revisa cuando la solicitud está en revisión y su etapa aún no decidió. */
  protected readonly canReview = computed(
    () => this.tray.isApprover() && this.review.inReview() && !this.review.myDecision(),
  );
  /**
   * El revisor evalúa un documento cuando la solicitud está en revisión para su bandeja o cuando el backend indica que
   * ese documento ya se envió (`is_send`), aunque su etapa siga en PENDING (p. ej. SMA).
   */
  protected canReviewDoc(document: EntryDocument): boolean {
    return (
      this.tray.isApprover() &&
      !this.review.closed() &&
      !this.review.myDecision() &&
      (this.review.inReview() || document.enviado)
    );
  }

  /** Requisitos que se muestran: el revisor solo ve los documentos de su categoría (SMA → SMA; Gestor → GESTOR). */
  protected readonly rows = computed(() =>
    this.tray.isApprover()
      ? this.progress.rows().filter((r) => this.reviewsDoc(r))
      : this.progress.rows(),
  );
  /** Documentos sin requisito configurado, con el mismo filtro por categoría para el revisor. */
  protected readonly otherDocuments = computed(() =>
    this.tray.isApprover()
      ? this.progress.otherDocuments().filter((d) => reviewsDocument(this.profile(), d.categoria))
      : this.progress.otherDocuments(),
  );

  /** Perfil de esta bandeja (para saber qué revisa). */
  protected readonly profile = computed(() => this.tray.detail.value()?.perfil ?? '');

  /**
   * Si este revisor aprueba/observa el documento: según su `category` (la del documento cargado o, si aún no hay, la
   * configurada en el requisito). GESTOR → Gestor; SMA → SMA; Salud ninguno.
   */
  protected reviewsDoc(row: RequirementRow): boolean {
    return reviewsDocument(this.profile(), row.document?.categoria || row.requirement.category);
  }
  /** El revisor espera a que el solicitante envíe la solicitud. */
  protected readonly waitingSubmit = computed(
    () =>
      this.tray.isApprover() &&
      !this.review.inReview() &&
      !this.review.closed() &&
      !this.review.observed(),
  );
  /** El solicitante puede cargar mientras no esté en revisión ni cerrada. */
  protected readonly canEdit = computed(
    () => this.tray.canUpload() && !this.review.inReview() && !this.review.closed(),
  );
  /** Puede enviar por primera vez (las observadas se reenvían desde el resultado). */
  protected readonly canSubmit = computed(() => this.canEdit() && !this.isObservedRequest());

  protected readonly observationsView = computed<readonly OutcomeObservation[]>(() => {
    const labels = new Map<string, string>();
    for (const row of this.progress.rows()) {
      if (row.document) labels.set(row.document.id, row.requirement.label);
    }
    return this.review.observations().map((o) => ({
      label: o.documentId ? (labels.get(o.documentId) ?? 'Documento') : 'Solicitud',
      meta: [o.usuario, this.format.dateTime(o.fecha)].filter(Boolean).join(' · '),
      comentario: o.comentario,
    }));
  });

  protected readonly reviewHeading = computed(
    () => `Revisar ${this.tray.detail.value()?.numero ?? ''}`,
  );
  protected readonly description = computed(() => {
    if (!this.tray.isApprover()) {
      return this.tray.canUpload()
        ? 'Completa los requisitos definidos para este tipo de ingreso.'
        : `Solo lectura: ${this.tray.completedByLabel() || 'otro perfil'} completa los requisitos de este tipo de ingreso.`;
    }
    // Solo los documentos obligatorios que revisa este perfil (Gestor → SCTR; SMA → el resto; Salud → ninguno).
    const mine = this.progress.required().filter((r) => this.reviewsDoc(r));
    const approved = mine.filter((r) => r.document?.estado.toUpperCase() === 'APPROVED').length;
    const status = entryStatusView(this.review.estado()).label;
    return mine.length
      ? `${status} · ${approved} de ${mine.length} ${mine.length === 1 ? 'documento a tu cargo aprobado' : 'documentos a tu cargo aprobados'}`
      : status;
  });

  protected readonly progressTitle = computed(() => {
    const { completed, required, observed } = this.progress;
    const base = `${completed()} de ${required().length} requisitos completos`;
    const n = observed();
    return n ? `${base} · ${n} ${n === 1 ? 'observado' : 'observados'}` : base;
  });

  /** "Corregir": lleva a la lista de requisitos. */
  protected scrollToList(): void {
    this.host.nativeElement.querySelector('#requisitos')?.scrollIntoView({ behavior: 'smooth' });
  }

  // ----- Carga de documentos (solicitante) -----

  protected readonly uploadOpen = signal(false);
  protected readonly uploadRequirement = signal<EntryRequirement | null>(null);
  protected readonly uploadReplacing = signal<EntryDocument | null>(null);
  protected readonly uploadSubject = computed(() => {
    const req = this.uploadRequirement();
    return req ? `${req.label} · ${req.required ? 'Obligatorio' : 'Opcional'} · de solicitud` : '';
  });
  /** Registra el archivo como documento del requisito; si reemplaza, quita el anterior. */
  protected readonly saveRequirementFile = (file: StoredFile): Observable<unknown> => {
    const requirement = this.uploadRequirement();
    if (!requirement) throw new Error('Sin requisito');
    const previous = this.uploadReplacing();
    return this.requests
      .addDocument({
        trayId: this.id(),
        category: requirement.category,
        typeDocument: requirement.key,
        fileId: file.id,
      })
      .pipe(
        switchMap((doc) =>
          previous
            ? this.requests.removeDocument(this.id(), previous.id).pipe(map(() => doc))
            : of(doc),
        ),
      );
  };

  protected openUpload(row: RequirementRow): void {
    this.uploadRequirement.set(row.requirement);
    this.uploadReplacing.set(row.document);
    this.uploadOpen.set(true);
  }

  protected onSaved(): void {
    const texts = this.uploadReplacing() ? this.modals.replaceDocument : this.modals.uploadDocument;
    this.toast.success(texts.success);
    this.tray.documents.reload();
  }

  // ----- Revisión (revisor) -----

  /** Documento que se está aprobando u observando. */
  protected readonly evaluating = signal<string | null>(null);
  protected readonly observing = signal<{ document: EntryDocument; label: string } | null>(null);
  protected readonly observeOpen = signal(false);

  protected approve(document: EntryDocument): void {
    const request = this.requests.evaluateDocument(
      this.id(),
      document.id,
      DOCUMENT_EVALUATION.APPROVE,
    );
    this.run(document.id, request, 'Documento aprobado.');
  }

  /** Deshace la aprobación u observación del documento (REVERT): vuelve a quedar por revisar. */
  protected revert(document: EntryDocument): void {
    const request = this.requests.evaluateDocument(
      this.id(),
      document.id,
      DOCUMENT_EVALUATION.REVERT,
    );
    this.run(document.id, request, 'Revisión revertida.');
  }

  protected openObserve(document: EntryDocument, label: string): void {
    this.observing.set({ document, label });
    this.observeOpen.set(true);
  }

  /**
   * Observa el documento (`entry-documents/evaluate` REVERT). El comentario no se guarda: EvaluateDocumentDto aún no
   * tiene `comment` (pendientes con backend 35).
   */
  protected observeDocument(_comentario: string): void {
    const document = this.observing()?.document;
    if (!document) return;
    const request = this.requests.evaluateDocument(
      this.id(),
      document.id,
      DOCUMENT_EVALUATION.OBSERVE,
    );
    this.run(document.id, request, this.modals.observeDocument.success);
  }

  private run(documentId: string, request: Observable<void>, success: string): void {
    if (this.evaluating()) return;
    this.evaluating.set(documentId);
    request.subscribe({
      next: () => {
        this.evaluating.set(null);
        this.observeOpen.set(false);
        this.toast.success(success);
        this.tray.documents.reload();
        this.review.reload();
      },
      error: (error: ApiError) => {
        this.evaluating.set(null);
        this.toast.error(error.message || 'No se pudo guardar la revisión del documento.');
      },
    });
  }
}
