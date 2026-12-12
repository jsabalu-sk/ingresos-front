import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import { ApiError } from '@core/models';
import { ToastService } from '@core/services/toast.service';
import { PersonFieldsComponent } from '@shared/forms/person-fields/person-fields.component';
import { personFormGroup } from '@shared/forms/person-fields/person-form';
import {
  ButtonComponent,
  FormFieldComponent,
  PageTitleComponent,
  SelectComponent,
  toSelectOptions,
} from '@shared/ui';
import { InductionRepository } from '../../data/induction.repository';
import {
  INDUCTION_TYPES,
  INDUCTION_TYPE_LABELS,
  InductionType,
} from '../../models/induction.model';

@Component({
  selector: 'app-new-induction-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    PageTitleComponent,
    FormFieldComponent,
    PersonFieldsComponent,
    ButtonComponent,
    SelectComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  templateUrl: './new-induction.page.html',
})
export class NewInductionPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly repository = inject(InductionRepository);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly paths = APP_PATHS;
  protected readonly inductionTypes = toSelectOptions(
    Object.values(INDUCTION_TYPES),
    (type) => type,
    (type) => INDUCTION_TYPE_LABELS[type],
  );

  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly submitted = signal(false);

  protected readonly form = this.fb.group({
    persona: personFormGroup(this.fb),
    tipo: [INDUCTION_TYPES.GENERAL as InductionType, Validators.required],
  });

  /** Registra la inducción y vuelve al listado. */
  protected submit(): void {
    this.submitted.set(true);
    if (this.form.invalid || this.saving()) return;

    const { tipo, persona } = this.form.getRawValue();
    this.saving.set(true);
    this.errorMessage.set(null);
    this.repository.create({ tipo, persona }).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.success('Inducción creada.');
        void this.router.navigateByUrl(APP_PATHS.inductions);
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.errorMessage.set(error.message);
      },
    });
  }
}
