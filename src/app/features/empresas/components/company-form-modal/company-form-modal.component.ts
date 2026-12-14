import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  model,
  output,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { CompanyService } from '@core/tenant/company.service';
import { controlError } from '@shared/forms/form-errors';
import { SubmitState } from '@shared/forms/submit-state';
import { minTrimmedLength } from '@shared/forms/validators';
import { FormFieldComponent, ModalComponent } from '@shared/ui';

/** Modal "Nueva empresa": nombre y descripción (POST systems/add-company). */
@Component({
  selector: 'app-company-form-modal',
  imports: [ReactiveFormsModule, ModalComponent, FormFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './company-form-modal.component.html',
})
export class CompanyFormModalComponent {
  private readonly companies = inject(CompanyService);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly open = model(false);
  readonly saved = output<void>();

  protected readonly texts = MODAL_TEXTS.newCompany;
  protected readonly form = this.fb.group({
    nombre: ['', [Validators.required, minTrimmedLength(2)]],
    descripcion: ['', [Validators.required, minTrimmedLength(2)]],
  });
  protected readonly submitted = signal(false);
  protected readonly submission = new SubmitState();

  constructor() {
    // Formulario vacío cada vez que se abre.
    effect(() => {
      if (!this.open()) return;
      this.form.reset();
      this.submitted.set(false);
      this.submission.reset();
    });
  }

  protected fieldError(name: 'nombre' | 'descripcion'): string | null {
    return controlError(this.form.controls[name], this.submitted());
  }

  protected close(): void {
    if (!this.submission.saving()) this.open.set(false);
  }

  protected save(): void {
    this.submitted.set(true);
    if (this.form.invalid) return;

    this.submission.run(this.companies.create(this.form.getRawValue()), {
      fallbackError: this.texts.error,
      onSuccess: () => {
        this.open.set(false);
        this.saved.emit();
      },
    });
  }
}
