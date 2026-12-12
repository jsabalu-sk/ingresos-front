import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  model,
  output,
  signal,
} from '@angular/core';
import { ApproverUserRepository } from '@core/approvers';
import { MODAL_TEXTS, ModalTexts } from '@core/config/modal-texts';
import { isTrayProfile, trayProfileLabel } from '@core/config/profiles';
import { ApiError } from '@core/models';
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
  private readonly approverUsers = inject(ApproverUserRepository);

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

  /** Se piden al abrir el modal. */
  protected readonly users = tenantResource({
    params: () => (this.approver() ? true : undefined),
    stream: () => this.approverUsers.list(),
  });
  /** Todos menos quien aprueba ahora. */
  private readonly candidates = computed(() =>
    (this.users.value() ?? []).filter((u) => String(u.id) !== String(this.approver()?.usuarioId)),
  );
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
  protected readonly saving = signal(false);
  protected readonly errorText = signal<string | null>(null);
  protected readonly fieldError = computed(() =>
    this.submitted() && !this.userId() ? 'Elige al nuevo aprobador.' : null,
  );

  constructor() {
    // Cada vez que se abre empieza vacío.
    effect(() => {
      if (!this.approver()) return;
      this.userId.set('');
      this.submitted.set(false);
      this.errorText.set(null);
    });
  }

  protected close(): void {
    if (!this.saving()) this.approver.set(null);
  }

  protected save(): void {
    this.submitted.set(true);
    const approver = this.approver();
    const user = this.candidates().find((u) => String(u.id) === this.userId());
    if (this.saving() || !approver || !user) return;

    this.saving.set(true);
    this.errorText.set(null);
    this.repository.changeApprover(approver.id, user).subscribe({
      next: () => {
        this.saving.set(false);
        this.approver.set(null);
        this.saved.emit();
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.errorText.set(
          [400, 409, 422].includes(error.status) && error.message
            ? error.message
            : MODAL_TEXTS.changeApprover.error,
        );
      },
    });
  }
}
