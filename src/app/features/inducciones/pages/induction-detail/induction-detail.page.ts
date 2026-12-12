import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { APP_PATHS } from '@core/config/app-paths';
import { ApiError } from '@core/models';
import { fullName } from '@core/people';
import { ToastService } from '@core/services/toast.service';
import { controlError } from '@shared/forms/form-errors';
import {
  ButtonComponent,
  FormFieldComponent,
  IconComponent,
  PageTitleComponent,
  SpinnerComponent,
} from '@shared/ui';
import { InductionStatusComponent } from '../../components/induction-status/induction-status.component';
import { InductionRepository } from '../../data/induction.repository';
import {
  INDUCTION_STATUS,
  Induction,
  InductionResult,
  InductionStatus,
  typeLabel,
} from '../../models/induction.model';

const ACCEPTED_FILES = 'application/pdf,image/*';
const RESULTS: readonly { value: InductionResult; label: string }[] = [
  { value: INDUCTION_STATUS.APROBADO, label: 'Aprobado' },
  { value: INDUCTION_STATUS.DESAPROBADO, label: 'Desaprobado' },
];

@Component({
  selector: 'app-induction-detail-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    PageTitleComponent,
    ButtonComponent,
    FormFieldComponent,
    IconComponent,
    SpinnerComponent,
    InductionStatusComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  templateUrl: './induction-detail.page.html',
})
export class InductionDetailPage {
  /** Id de la inducción (parámetro :id de la ruta). */
  readonly id = input.required<string>();

  private readonly repository = inject(InductionRepository);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly paths = APP_PATHS;
  protected readonly typeLabel = typeLabel;
  protected readonly results = RESULTS;
  protected readonly acceptedFiles = ACCEPTED_FILES;

  protected readonly resource = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.repository.getById(params),
  });
  /** Inducción mostrada; se reemplaza por la respuesta al guardar. */
  protected readonly induction = linkedSignal<Induction | null>(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );

  /** Nombre del archivo de evidencia elegido (o el ya guardado). */
  protected readonly evidence = linkedSignal<string | null>(
    () => this.induction()?.evaluacion?.evidencia ?? null,
  );
  protected readonly completed = computed(() => {
    const estado = this.induction()?.estado;
    return estado === INDUCTION_STATUS.APROBADO || estado === INDUCTION_STATUS.DESAPROBADO;
  });
  /** Estado del ciclo: con evidencia y sin evaluación guardada pasa a "En progreso". */
  protected readonly status = computed<InductionStatus>(() => {
    const current = this.induction()?.estado ?? INDUCTION_STATUS.PENDIENTE;
    return current === INDUCTION_STATUS.PENDIENTE && this.evidence()
      ? INDUCTION_STATUS.EN_PROGRESO
      : current;
  });
  protected readonly personName = computed(() => {
    const induction = this.induction();
    return induction ? fullName(induction.persona) : '';
  });

  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  private readonly submitted = signal(false);

  protected readonly form = this.fb.group({
    horas: [0, [Validators.required, Validators.min(1), Validators.max(999)]],
    fechaInicio: [''],
    fechaFin: [''],
    resultado: this.fb.control<InductionResult | ''>('', Validators.required),
  });

  constructor() {
    // Los campos de evaluación se habilitan solo con evidencia y mientras la inducción no esté completada.
    effect(() => {
      const editable = !!this.evidence() && !this.completed();
      if (editable) this.form.enable({ emitEvent: false });
      else this.form.disable({ emitEvent: false });
    });
    // Al cargar una inducción ya evaluada, muestra sus valores.
    effect(() => {
      const evaluation = this.induction()?.evaluacion;
      if (!evaluation) return;
      this.form.patchValue({
        horas: evaluation.horas,
        fechaInicio: evaluation.fechaInicio ?? '',
        fechaFin: evaluation.fechaFin ?? '',
        resultado: evaluation.resultado,
      });
    });
  }

  /** Mensaje de error de un campo de la evaluación, o null si no debe mostrarse. */
  protected fieldError(field: 'horas' | 'resultado' | 'fechaFin'): string | null {
    if (field === 'fechaFin' && this.form.hasError('dateRange'))
      return 'La fecha de fin debe ser posterior a la de inicio.';
    return controlError(this.form.controls[field], this.submitted());
  }

  /** Toma el archivo elegido como evidencia. */
  protected onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) this.evidence.set(file.name);
  }

  /** Guarda la evidencia y la evaluación. */
  protected save(): void {
    this.submitted.set(true);
    const evidence = this.evidence();
    const { horas, fechaInicio, fechaFin, resultado } = this.form.getRawValue();
    const rangeOk = !fechaInicio || !fechaFin || fechaInicio <= fechaFin;
    this.form.setErrors(rangeOk ? null : { dateRange: true });
    if (!evidence || this.form.invalid || !rangeOk || !resultado || this.saving()) return;

    this.saving.set(true);
    this.errorMessage.set(null);
    this.repository
      .saveEvaluation(this.id(), {
        evidencia: evidence,
        horas,
        fechaInicio: fechaInicio || undefined,
        fechaFin: fechaFin || undefined,
        resultado,
      })
      .subscribe({
        next: (updated) => {
          this.saving.set(false);
          this.induction.set(updated);
          this.toast.success('Evaluación guardada.');
        },
        error: (error: ApiError) => {
          this.saving.set(false);
          this.errorMessage.set(error.message);
        },
      });
  }
}
