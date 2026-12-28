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
import { Observable, tap } from 'rxjs';
import { APP_PATHS } from '@core/config/app-paths';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { FileOpenerService, StoredFile } from '@core/files';
import { fullName } from '@core/people';
import { ToastService } from '@core/services/toast.service';
import { DATE_RANGE_MESSAGE, controlError } from '@shared/forms/form-errors';
import { SubmitState } from '@shared/forms/submit-state';
import { dateRangeValidator } from '@shared/forms/validators';
import {
  AlertComponent,
  BadgeComponent,
  ButtonComponent,
  CardComponent,
  FormFieldComponent,
  IconComponent,
  ModalComponent,
  PageTitleComponent,
  SpinnerComponent,
} from '@shared/ui';
import { UploadDocumentModalComponent } from '@shared/files/upload-document-modal/upload-document-modal.component';
import { InductionStatusComponent } from '../../components/induction-status/induction-status.component';
import { InductionRepository } from '../../data/induction.repository';
import {
  INDUCTION_STATUS,
  InductionEvidence,
  InductionResult,
  typeLabel,
} from '../../models/induction.model';

const ACCEPTED_FILES = 'application/pdf,image/*';
const RESULTS: readonly { value: InductionResult; label: string; checkedClass: string }[] = [
  {
    value: INDUCTION_STATUS.APROBADO,
    label: 'Aprobado',
    checkedClass:
      'has-checked:border-success/50 has-checked:bg-success-soft has-checked:text-success',
  },
  {
    value: INDUCTION_STATUS.DESAPROBADO,
    label: 'Desaprobado',
    checkedClass: 'has-checked:border-danger/50 has-checked:bg-danger-soft has-checked:text-danger',
  },
];

@Component({
  selector: 'app-induction-detail-page',
  imports: [
    ReactiveFormsModule,
    RouterLink,
    PageTitleComponent,
    AlertComponent,
    BadgeComponent,
    ButtonComponent,
    CardComponent,
    FormFieldComponent,
    IconComponent,
    ModalComponent,
    SpinnerComponent,
    UploadDocumentModalComponent,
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
  protected readonly opener = inject(FileOpenerService);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly paths = APP_PATHS;
  protected readonly typeLabel = typeLabel;
  protected readonly results = RESULTS;
  protected readonly acceptedFiles = ACCEPTED_FILES;

  protected readonly resource = rxResource({
    params: () => this.id(),
    stream: ({ params }) => this.repository.getById(params),
  });
  protected readonly induction = computed(() =>
    this.resource.hasValue() ? this.resource.value() : null,
  );

  /** Evidencia subida en esta visita; se olvida al cambiar de inducción. */
  private readonly uploaded = linkedSignal<string, InductionEvidence | null>({
    source: this.id,
    computation: () => null,
  });
  protected readonly evidence = computed(
    () => this.uploaded() ?? this.induction()?.evidencia ?? null,
  );
  protected readonly completed = computed(() => {
    const estado = this.induction()?.estado;
    return estado === INDUCTION_STATUS.APROBADO || estado === INDUCTION_STATUS.DESAPROBADO;
  });
  /** Se evalúa con evidencia cargada (o ya en progreso) y mientras no esté completada. */
  protected readonly editable = computed(
    () =>
      !this.completed() &&
      (!!this.evidence() || this.induction()?.estado === INDUCTION_STATUS.EN_PROGRESO),
  );
  protected readonly personName = computed(() => {
    const induction = this.induction();
    return induction ? fullName(induction.persona) : '';
  });

  protected readonly uploadOpen = signal(false);
  protected readonly finishOpen = signal(false);
  protected readonly finishTexts = MODAL_TEXTS.finishInduction;

  protected readonly submission = new SubmitState();
  protected readonly finishing = new SubmitState();
  private readonly submitted = signal(false);

  protected readonly form = this.fb.group(
    {
      inicio: ['', Validators.required],
      fin: ['', Validators.required],
      horas: [0, [Validators.required, Validators.min(1), Validators.max(999)]],
      resultado: this.fb.control<InductionResult | ''>('', Validators.required),
      comentario: [''],
    },
    { validators: dateRangeValidator },
  );

  constructor() {
    // Los campos de evaluación se habilitan solo cuando la inducción se puede evaluar.
    effect(() => {
      if (this.editable()) this.form.enable({ emitEvent: false });
      else this.form.disable({ emitEvent: false });
    });
    // Muestra la evaluación guardada sin pisar lo que se esté escribiendo.
    effect(() => {
      const evaluation = this.induction()?.evaluacion;
      if (!evaluation || this.form.dirty) return;
      this.form.patchValue({
        // Si el detalle no trae las fechas, se conservan las escritas.
        ...(evaluation.inicio && { inicio: evaluation.inicio }),
        ...(evaluation.fin && { fin: evaluation.fin }),
        horas: evaluation.horas,
        resultado: evaluation.resultado,
        comentario: evaluation.comentario ?? '',
      });
    });
  }

  /** Mensaje de error de un campo de la evaluación, o null si no debe mostrarse. */
  protected fieldError(field: 'inicio' | 'fin' | 'horas' | 'resultado'): string | null {
    const control = this.form.controls[field];
    if (field === 'fin' && !control.errors && this.form.hasError('dateRange'))
      return this.submitted() || control.touched ? DATE_RANGE_MESSAGE : null;
    return controlError(control, this.submitted());
  }

  /** Asocia a la inducción el archivo que subió el modal. */
  protected readonly registerEvidence = (file: StoredFile): Observable<void> =>
    this.repository.addEvidence(this.id(), file.id).pipe(
      tap(() =>
        this.uploaded.set({
          nombre: file.nombre || 'Evidencia',
          storageKey: file.storageKey || null,
        }),
      ),
    );

  /** Avisa y vuelve a pedir el detalle tras cargar la evidencia. */
  protected onEvidenceSaved(): void {
    this.toast.success('Evidencia cargada.');
    this.resource.reload();
  }

  /** Guarda fechas, horas, resultado y comentario. */
  protected save(): void {
    this.submitted.set(true);
    const { resultado, ...evaluation } = this.form.getRawValue();
    if (!this.editable() || this.form.invalid || !resultado) return;

    const request = this.repository.saveEvaluation(this.id(), { ...evaluation, resultado });
    this.submission.run(request, {
      backendStatuses: 'all',
      onSuccess: () => {
        this.form.markAsPristine();
        this.toast.success('Evaluación guardada.');
        this.resource.reload();
      },
    });
  }

  /** Abre la confirmación para cerrar la evaluación. */
  protected askFinish(): void {
    this.finishing.reset();
    this.finishOpen.set(true);
  }

  /** Cierra la evaluación guardada. */
  protected finish(): void {
    this.finishing.run(this.repository.finishEvaluation(this.id()), {
      backendStatuses: 'all',
      fallbackError: this.finishTexts.error,
      onSuccess: () => {
        this.finishOpen.set(false);
        this.toast.success(this.finishTexts.success);
        this.resource.reload();
      },
    });
  }
}
