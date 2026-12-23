import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { personRequirementLabel } from '@core/entry-types';
import { Observable } from 'rxjs';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { FileOpenerService, StoredFile } from '@core/files';
import { ApiError } from '@core/models';
import { fullName } from '@core/people';
import { ToastService } from '@core/services/toast.service';
import {
  BadgeComponent,
  ButtonComponent,
  EmptyStateComponent,
  SkeletonComponent,
} from '@shared/ui';
import { UploadDocumentModalComponent } from '@shared/files/upload-document-modal/upload-document-modal.component';
import { EntryRequestRepository } from '../../data/entry-request.repository';
import { AddPersonModalComponent } from '../../components/add-person-modal/add-person-modal.component';
import { ReviewCommentModalComponent } from '../../components/review-comment-modal/review-comment-modal.component';
import {
  DOCUMENT_EVALUATION,
  DocumentEvaluation,
  INSURANCE_FIX_HINT,
  PersonRequirement,
  isInsurance,
  isObservedDocument,
  needsFile,
  reviewsPersonRequirement,
  personRequirementStatus,
} from '../../models';
import { EntryTrayContext } from '../../data/entry-tray-context';

/** P-11 · Requisitos de una persona: el solicitante responde (response-evaluation) y el revisor evalúa (evaluate). */
@Component({
  selector: 'app-entry-person-page',
  imports: [
    RouterLink,
    BadgeComponent,
    ButtonComponent,
    EmptyStateComponent,
    SkeletonComponent,
    AddPersonModalComponent,
    ReviewCommentModalComponent,
    UploadDocumentModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './entry-person.page.html',
})
export class EntryPersonPage {
  private readonly toast = inject(ToastService);
  private readonly repository = inject(EntryRequestRepository);
  protected readonly files = inject(FileOpenerService);

  /** Estado compartido con la vista de la solicitud. */
  private readonly ctx = inject(EntryTrayContext);
  /** `entry_tray_id` de la solicitud abierta. */
  protected readonly id = this.ctx.id;
  /** `entry_customer_id` de la URL (/solicitudes/:id/personas/:personId). */
  readonly personId = input.required<string>();

  protected readonly modals = MODAL_TEXTS;
  protected readonly tray = this.ctx.tray;
  protected readonly review = this.ctx.review;
  protected readonly peopleState = this.ctx.people;

  protected readonly person = computed(
    () => this.peopleState.people().find((p) => p.id === this.personId()) ?? null,
  );
  protected readonly heading = computed(() => {
    const person = this.person();
    return person ? fullName(person.persona) : 'Persona';
  });
  protected readonly description = computed(() => {
    const p = this.person()?.persona;
    return p
      ? `${p.tipoDocumento} ${p.numeroDocumento} · Requisitos definidos para esta persona`
      : '';
  });
  /**
   * Requisitos que se muestran: el revisor solo ve los que le toca revisar (Gestor → SEGURO, no el CAMO;
   * Salud ocupacional → CAMO). El solicitante ve todos.
   */
  private readonly visibleRequirements = computed(() => {
    const requisitos = this.person()?.requisitos ?? [];
    if (!this.tray.isApprover()) return requisitos;
    const profile = this.tray.detail.value()?.perfil ?? '';
    return requisitos.filter((r) => reviewsPersonRequirement(profile, r.tipo));
  });
  protected readonly rows = computed(() =>
    this.visibleRequirements().map((requirement) => ({
      requirement,
      label: personRequirementLabel(requirement.tipo),
      status: personRequirementStatus(requirement),
      observed: isObservedDocument(requirement.estado),
      approved: requirement.estado.toUpperCase() === 'APPROVED',
      file: needsFile(requirement),
      insurance: isInsurance(requirement),
      /** El revisor evalúa lo que ya se respondió, o lo que no pide archivo. */
      reviewable: !!requirement.valor || !needsFile(requirement),
      /** Este perfil revisa este tipo (p. ej. Salud ocupacional solo el CAMO; el SEGURO, el Gestor). */
      mine: reviewsPersonRequirement(this.tray.detail.value()?.perfil ?? '', requirement.tipo),
    })),
  );

  /** El solicitante carga mientras no esté en revisión ni cerrada. */
  protected readonly canEdit = computed(
    () => this.tray.canUpload() && !this.review.inReview() && !this.review.closed(),
  );
  /** El aprobador evalúa con datos reales (lo respondido en entry-customers), no con el estado simulado. */
  protected readonly canReview = computed(() => this.tray.isApprover() && !this.review.finished());

  // ----- Datos de la persona -----
  protected readonly editOpen = signal(false);
  protected readonly canEditPerson = computed(() => {
    const person = this.person();
    return this.canEdit() && !!person && !person.deshabilitada;
  });

  protected onPersonSaved(): void {
    this.toast.success(this.modals.editPerson.success);
    this.peopleState.resource.reload();
  }

  // ----- Carga -----
  protected readonly uploadOpen = signal(false);
  protected readonly uploading = signal<PersonRequirement | null>(null);
  protected readonly uploadSubject = computed(() => {
    const req = this.uploading();
    return req ? `${personRequirementLabel(req.tipo)} · Obligatorio · de persona` : '';
  });
  /** Responde el requisito con la clave del archivo subido (POST entry-customers/response-evaluation). */
  protected readonly saveFile = (file: StoredFile): Observable<void> => {
    const req = this.uploading();
    if (!req) throw new Error('Sin requisito');
    return this.repository.respondPersonRequirement(req.id, file.storageKey);
  };

  protected openUpload(requirement: PersonRequirement): void {
    this.uploading.set(requirement);
    this.uploadOpen.set(true);
  }

  protected onSaved(): void {
    this.toast.success(this.uploading()?.valor ? 'Documento reemplazado.' : 'Documento cargado.');
    this.peopleState.resource.reload();
  }

  // ----- Revisión -----
  protected readonly evaluating = signal<string | null>(null);
  protected readonly observing = signal<PersonRequirement | null>(null);
  protected readonly observeOpen = signal(false);
  protected readonly insuranceHint = INSURANCE_FIX_HINT;
  private readonly observingInsurance = computed(() => {
    const requirement = this.observing();
    return !!requirement && isInsurance(requirement);
  });
  protected readonly observeTexts = computed(() =>
    this.observingInsurance() ? this.modals.observeInsurance : this.modals.observePersonRequirement,
  );
  protected readonly observePlaceholder = computed(() =>
    this.observingInsurance()
      ? 'Ej.: La persona no figura en el SCTR, o su documento no coincide.'
      : 'Escribe el motivo de la observación',
  );

  protected approve(requirement: PersonRequirement): void {
    this.evaluate(requirement, DOCUMENT_EVALUATION.APPROVE, 'Requisito aprobado.');
  }

  /** Deshace la aprobación u observación (REVERT): vuelve a quedar por revisar. */
  protected revert(requirement: PersonRequirement): void {
    this.evaluate(requirement, DOCUMENT_EVALUATION.REVERT, 'Revisión revertida.');
  }

  protected openObserve(requirement: PersonRequirement): void {
    this.observing.set(requirement);
    this.observeOpen.set(true);
  }

  protected observe(comentario: string): void {
    const requirement = this.observing();
    if (requirement) {
      this.evaluate(
        requirement,
        DOCUMENT_EVALUATION.OBSERVE,
        this.observeTexts().success,
        comentario,
      );
    }
  }

  private evaluate(
    requirement: PersonRequirement,
    result: DocumentEvaluation,
    success: string,
    comentario?: string,
  ): void {
    if (this.evaluating()) return;
    this.evaluating.set(requirement.id);
    this.repository
      .evaluatePersonRequirement(this.id(), requirement.id, result, comentario)
      .subscribe({
        next: () => {
          this.evaluating.set(null);
          this.observeOpen.set(false);
          this.toast.success(success);
          this.peopleState.resource.reload();
        },
        error: (error: ApiError) => {
          this.evaluating.set(null);
          this.toast.error(error.message || 'No se pudo guardar la revisión.');
        },
      });
  }
}
