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
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApproverUserOption } from '@core/approvers';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { APPROVER_PROFILES, ApproverProfile } from '@core/config/profiles';
import { Location, Organization } from '@core/locations';
import { ApiError } from '@core/models';
import { controlError } from '@shared/forms/form-errors';
import { FormFieldComponent, ModalComponent, SelectComponent, toSelectOptions } from '@shared/ui';
import { ApproversRepository } from '../../data/approvers.repository';

type AssignField = 'usuarioId' | 'organizationId' | 'locationId' | 'profile';

/** Modal "Asociar usuario": usuario + sociedad → sede + perfil (POST mantainer/association-location). */
@Component({
  selector: 'app-assign-approver-modal',
  imports: [ReactiveFormsModule, ModalComponent, FormFieldComponent, SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './assign-approver-modal.component.html',
})
export class AssignApproverModalComponent {
  private readonly repository = inject(ApproversRepository);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly open = model(false);
  readonly users = input<readonly ApproverUserOption[]>([]);
  readonly organizations = input<readonly Organization[]>([]);
  readonly locations = input<readonly Location[]>([]);
  /** Emite el perfil asociado, para que la lista pase a ese filtro. */
  readonly saved = output<ApproverProfile>();

  protected readonly texts = MODAL_TEXTS.assignApprover;
  protected readonly profiles = APPROVER_PROFILES;

  protected readonly form = this.fb.group({
    usuarioId: ['', Validators.required],
    organizationId: ['', Validators.required],
    locationId: ['', Validators.required],
    profile: ['' as ApproverProfile | '', Validators.required],
  });
  private readonly organizationId = toSignal(this.form.controls.organizationId.valueChanges, {
    initialValue: '',
  });
  /** Sedes de la sociedad elegida. */
  protected readonly organizationLocations = computed(() =>
    this.locations().filter((l) => l.organizationId === this.organizationId()),
  );
  protected readonly userOptions = computed(() =>
    toSelectOptions(
      this.users(),
      (u) => u.id,
      (u) => `${u.nombre} · ${u.email}`,
    ),
  );
  protected readonly organizationOptions = computed(() =>
    toSelectOptions(
      this.organizations(),
      (o) => o.id,
      (o) => o.nombre,
    ),
  );
  protected readonly locationOptions = computed(() =>
    toSelectOptions(
      this.organizationLocations(),
      (l) => l.id,
      (l) => l.nombre,
    ),
  );

  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorText = signal<string | null>(null);

  constructor() {
    // Cada vez que se abre empieza vacío.
    effect(() => {
      if (!this.open()) return;
      this.form.reset({ usuarioId: '', organizationId: '', locationId: '', profile: '' });
      this.submitted.set(false);
      this.saving.set(false);
      this.errorText.set(null);
    });
    // Al cambiar de sociedad, la sede elegida deja de valer.
    this.form.controls.organizationId.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.form.controls.locationId.setValue(''));
  }

  protected fieldError(name: AssignField): string | null {
    return controlError(this.form.controls[name], this.submitted());
  }

  protected close(): void {
    if (!this.saving()) this.open.set(false);
  }

  protected save(): void {
    this.submitted.set(true);
    const { usuarioId, locationId, profile } = this.form.getRawValue();
    if (this.saving() || this.form.invalid || !profile) return;

    this.saving.set(true);
    this.errorText.set(null);
    this.repository.create({ usuarioId, locationId, profile }).subscribe({
      next: () => {
        this.saving.set(false);
        this.open.set(false);
        this.saved.emit(profile);
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.errorText.set(
          [400, 409, 422].includes(error.status) && error.message
            ? error.message
            : (this.texts.error ?? null),
        );
      },
    });
  }
}
