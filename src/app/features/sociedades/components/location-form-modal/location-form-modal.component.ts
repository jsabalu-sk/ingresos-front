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
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { LocationRepository, Organization } from '@core/locations';
import { ApiError } from '@core/models';
import { TenantService } from '@core/tenant/tenant.service';
import { controlError } from '@shared/forms/form-errors';
import { minTrimmedLength } from '@shared/forms/validators';
import { FormFieldComponent, ModalComponent, SelectComponent, toSelectOptions } from '@shared/ui';

/** Qué se crea: una sociedad o una sede de una sociedad. */
export type LocationFormKind = 'organization' | 'location';

/** Modal "Nueva sociedad" / "Nueva sede" (POST /locations). */
@Component({
  selector: 'app-location-form-modal',
  imports: [ReactiveFormsModule, ModalComponent, FormFieldComponent, SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './location-form-modal.component.html',
})
export class LocationFormModalComponent {
  private readonly repository = inject(LocationRepository);
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly tenants = inject(TenantService);

  readonly open = model(false);
  readonly kind = input.required<LocationFormKind>();
  readonly organizations = input<readonly Organization[]>([]);
  protected readonly organizationOptions = computed(() =>
    toSelectOptions(this.organizations(), (o) => o.id, (o) => o.nombre),
  );
  /** Sociedad preseleccionada al crear una sede. */
  readonly organizationId = input<string | null>(null);
  readonly saved = output<LocationFormKind>();

  protected readonly texts = computed(() =>
    this.kind() === 'organization' ? MODAL_TEXTS.newOrganization : MODAL_TEXTS.newLocation,
  );
  protected readonly company = computed(() => this.tenants.current()?.nombre ?? '—');

  protected readonly form = this.fb.group({
    organizationId: [''],
    nombre: ['', [Validators.required, minTrimmedLength(2)]],
  });
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorText = signal<string | null>(null);

  constructor() {
    // Cada vez que se abre empieza vacío; la sociedad solo es obligatoria para una sede.
    effect(() => {
      if (!this.open()) return;
      const { organizationId } = this.form.controls;
      organizationId.setValidators(this.kind() === 'location' ? Validators.required : null);
      this.form.reset({ organizationId: this.organizationId() ?? '', nombre: '' });
      this.submitted.set(false);
      this.saving.set(false);
      this.errorText.set(null);
    });
  }

  protected fieldError(name: 'organizationId' | 'nombre'): string | null {
    return controlError(this.form.controls[name], this.submitted());
  }

  protected close(): void {
    if (!this.saving()) this.open.set(false);
  }

  protected save(): void {
    this.submitted.set(true);
    if (this.saving() || this.form.invalid) return;

    const { organizationId, nombre } = this.form.getRawValue();
    const request =
      this.kind() === 'organization'
        ? this.repository.createOrganization({ nombre })
        : this.repository.createLocation({ organizationId, nombre });

    this.saving.set(true);
    this.errorText.set(null);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.open.set(false);
        this.saved.emit(this.kind());
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.errorText.set(
          error.status === 400 && error.message ? error.message : (this.texts().error ?? null),
        );
      },
    });
  }
}
