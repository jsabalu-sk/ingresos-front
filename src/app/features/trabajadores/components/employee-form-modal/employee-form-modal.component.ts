import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  model,
  output,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder } from '@angular/forms';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { PersonFieldsComponent } from '@shared/forms/person-fields/person-fields.component';
import { personFormGroup } from '@shared/forms/person-fields/person-form';
import { SubmitState } from '@shared/forms/submit-state';
import { ModalComponent } from '@shared/ui';
import { EmployeesRepository } from '../../data/employees.repository';

/** Registra un trabajador (POST /employees). */
@Component({
  selector: 'app-employee-form-modal',
  imports: [ModalComponent, PersonFieldsComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './employee-form-modal.component.html',
})
export class EmployeeFormModalComponent {
  private readonly repository = inject(EmployeesRepository);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly open = model(false);
  readonly saved = output<void>();

  protected readonly texts = MODAL_TEXTS.newEmployee;
  protected readonly form = personFormGroup(this.fb);
  protected readonly submitted = signal(false);
  protected readonly submission = new SubmitState();

  constructor() {
    // El contrato no exige el apellido materno.
    this.form.controls.apellidoMaterno.clearValidators();
    this.form.controls.apellidoMaterno.updateValueAndValidity();

    // Cada vez que se abre empieza vacío.
    effect(() => {
      if (!this.open()) return;
      this.form.reset();
      this.submitted.set(false);
      this.submission.reset();
    });
  }

  protected close(): void {
    if (!this.submission.saving()) this.open.set(false);
  }

  protected save(): void {
    this.submitted.set(true);
    if (this.submission.saving()) return;
    if (this.form.invalid) {
      this.submission.setError(this.texts.error);
      return;
    }
    this.submission.run(this.repository.create(this.form.getRawValue()), {
      fallbackError: 'No se pudo registrar al trabajador.',
      backendStatuses: 'all',
      onSuccess: () => {
        this.open.set(false);
        this.saved.emit();
      },
    });
  }
}
