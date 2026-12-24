import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { MODAL_TEXTS, ModalTexts } from '@core/config/modal-texts';
import { isTrayProfile, trayProfileLabel } from '@core/config/profiles';
import { Id } from '@core/models';
import { SubmitState } from '@shared/forms/submit-state';
import { tenantResource } from '@core/tenant/tenant-resource';
import { FormFieldComponent, ModalComponent, SelectComponent, toSelectOptions } from '@shared/ui';
import { EntryAdminRepository } from '../../data/entry-admin.repository';
import { EntryApprover } from '../../models/entry-admin.model';

/** Modal "Cambiar aprobador": elige a otra persona para una etapa de la solicitud. */
@Component({
  selector: 'app-change-approver-modal',
  imports: [ModalComponent, FormFieldComponent, SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './change-approver-modal.component.html',
})
export class ChangeApproverModalComponent {
  private readonly repository = inject(EntryAdminRepository);

  /** Solicitud (`entry_request_id`) a la que pertenece la etapa. */
  readonly requestId = input.required<Id>();
  /** Aprobador a cambiar; null con el modal cerrado. */
  readonly approver = model<EntryApprover | null>(null);
  readonly saved = output<void>();

  protected readonly texts = computed<ModalTexts>(() => {
    const perfil = this.approver()?.perfil;
    return {
      ...MODAL_TEXTS.changeApprover,
      title: isTrayProfile(perfil)
        ? `Cambiar aprobador · ${trayProfileLabel(perfil)}`
        : MODAL_TEXTS.changeApprover.title,
    };
  });

  /** Se piden al abrir el modal: solo los del perfil de la etapa. */
  protected readonly users = tenantResource({
    params: () => {
      const approver = this.approver();
      return approver ? { requestId: this.requestId(), perfil: approver.perfil } : undefined;
    },
    stream: ({ requestId, perfil }) => this.repository.candidates(requestId, perfil),
  });
  /** Todos menos quien aprueba ahora (por id o, si no llega, por nombre). */
  private readonly candidates = computed(() => {
    const current = this.approver();
    return (this.users.value() ?? []).filter((u) =>
      current?.usuarioId
        ? String(u.id) !== String(current.usuarioId)
        : u.nombre !== current?.nombre,
    );
  });
  protected readonly options = computed(() =>
    toSelectOptions(
      this.candidates(),
      (u) => u.id,
      (u) => `${u.nombre} · ${u.email}`,
    ),
  );
  protected readonly placeholder = computed(() => {
    if (this.users.isLoading()) return 'Cargando aprobadores…';
    return this.options().length ? 'Seleccionar aprobador' : 'No hay otros aprobadores';
  });

  protected readonly userId = signal('');
  protected readonly submitted = signal(false);
  protected readonly submission = new SubmitState();
  protected readonly fieldError = computed(() =>
    this.submitted() && !this.userId() ? 'Elige al nuevo aprobador.' : null,
  );

  constructor() {
    // Cada vez que se abre empieza vacío.
    effect(() => {
      if (!this.approver()) return;
      this.userId.set('');
      this.submitted.set(false);
      this.submission.reset();
    });
  }

  protected close(): void {
    if (!this.submission.saving()) this.approver.set(null);
  }

  protected save(): void {
    this.submitted.set(true);
    const approver = this.approver();
    const user = this.candidates().find((u) => String(u.id) === this.userId());
    if (!approver || !user) return;

    this.submission.run(this.repository.changeApprover(approver.id, user.id), {
      fallbackError: MODAL_TEXTS.changeApprover.error,
      backendStatuses: [400, 409, 422],
      onSuccess: () => {
        this.approver.set(null);
        this.saved.emit();
      },
    });
  }
}
