import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { Subscription, map } from 'rxjs';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { localToday, nextDay } from '@core/data/date-utils';
import { DOCUMENT_UPLOAD_RULES, FileRepository, StoredFile } from '@core/files';
import { FormatService } from '@core/format/format.service';
import { ToastService } from '@core/services/toast.service';
import { controlError } from '@shared/forms/form-errors';
import { SubmitState } from '@shared/forms/submit-state';
import { minTrimmedLength } from '@shared/forms/validators';
import {
  ButtonComponent,
  FileDropComponent,
  FormFieldComponent,
  ModalComponent,
  ProgressBarComponent,
} from '@shared/ui';
import { EntryExtensionRepository } from '../../data/entry-extension.repository';

/** Largo máximo del motivo (como en MFINGRESOS). */
const MAX_REASON = 1000;

type UploadPhase = 'empty' | 'uploading' | 'done' | 'error';

/** "Solicitar ampliación": nueva fecha fin, motivo y un documento opcional que se sube al elegirlo. */
@Component({
  selector: 'app-extension-request-modal',
  imports: [
    ReactiveFormsModule,
    ModalComponent,
    FormFieldComponent,
    FileDropComponent,
    ProgressBarComponent,
    ButtonComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './extension-request-modal.component.html',
})
export class ExtensionRequestModalComponent {
  private readonly repository = inject(EntryExtensionRepository);
  private readonly files = inject(FileRepository);
  private readonly format = inject(FormatService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(NonNullableFormBuilder);

  readonly open = model(false);
  /** `entry_request_id` de la solicitud. */
  readonly requestId = input.required<string>();
  /** Fecha fin vigente de la solicitud. */
  readonly currentEnd = input<string | null>(null);
  readonly saved = output<void>();

  protected readonly texts = MODAL_TEXTS.requestExtension;
  protected readonly maxReason = MAX_REASON;
  protected readonly maxSize = this.format.fileSize(DOCUMENT_UPLOAD_RULES.maxBytes);
  /** La nueva fecha debe ser posterior a la vigente y no antes de hoy. */
  protected readonly minDate = computed(() => {
    const today = localToday();
    const end = this.currentEnd();
    if (!end) return today;
    const after = nextDay(end);
    return after > today ? after : today;
  });
  protected readonly currentEndLabel = computed(() => this.format.date(this.currentEnd()) || '—');

  protected readonly form = this.fb.group({
    fin: ['', Validators.required],
    motivo: ['', [Validators.required, minTrimmedLength(10), Validators.maxLength(MAX_REASON)]],
  });
  protected readonly submitted = signal(false);
  protected readonly submission = new SubmitState();
  protected readonly reasonLength = toSignal(
    this.form.controls.motivo.valueChanges.pipe(map((v) => v.length)),
    { initialValue: 0 },
  );

  protected readonly phase = signal<UploadPhase>('empty');
  protected readonly percent = signal(0);
  protected readonly fileLabel = signal('');
  protected readonly fileError = signal<string | null>(null);
  private stored: StoredFile | null = null;
  private upload: Subscription | null = null;

  constructor() {
    effect(() => {
      if (this.open()) this.reset();
    });
    inject(DestroyRef).onDestroy(() => this.upload?.unsubscribe());
  }

  protected fieldError(field: 'fin' | 'motivo'): string | null {
    const control = this.form.controls[field];
    const show = this.submitted() || control.touched;
    if (field === 'fin' && show && control.value && control.value < this.minDate())
      return `Debe ser posterior a la fecha fin actual (${this.currentEndLabel()}).`;
    return controlError(control, this.submitted());
  }

  /** Sube el documento apenas se elige; reemplaza al anterior. */
  protected attach(file: File): void {
    this.fileError.set(null);
    if (file.size > DOCUMENT_UPLOAD_RULES.maxBytes) {
      this.fileError.set(`El archivo supera el tamaño máximo de ${this.maxSize}.`);
      return;
    }
    this.stored = null;
    this.fileLabel.set(`${file.name} · ${this.format.fileSize(file.size)}`);
    this.percent.set(0);
    this.phase.set('uploading');
    this.upload?.unsubscribe();
    this.upload = this.files.upload(file).subscribe({
      next: (event) => {
        if (event.kind === 'progress') this.percent.set(event.percent);
        else {
          this.stored = event.file;
          this.phase.set('done');
        }
      },
      error: () => this.phase.set('error'),
    });
  }

  protected removeFile(): void {
    this.upload?.unsubscribe();
    this.stored = null;
    this.phase.set('empty');
    this.fileLabel.set('');
    this.fileError.set(null);
  }

  protected close(): void {
    if (!this.submission.saving()) this.open.set(false);
  }

  protected save(): void {
    this.submitted.set(true);
    if (this.submission.saving()) return;
    if (this.phase() === 'uploading') {
      this.submission.setError('Espera a que termine de subir el documento.');
      return;
    }
    const { fin, motivo } = this.form.getRawValue();
    if (this.form.invalid || fin < this.minDate()) {
      this.submission.setError('Revisa los datos marcados.');
      return;
    }
    const fileIds = this.phase() === 'done' && this.stored ? [this.stored.id] : [];
    this.submission.run(
      this.repository.request({ requestId: this.requestId(), fin, motivo, fileIds }),
      {
        fallbackError: this.texts.error,
        backendStatuses: [400, 403, 409, 422],
        onSuccess: () => {
          this.toast.success(this.texts.success);
          this.saved.emit();
          this.open.set(false);
        },
      },
    );
  }

  private reset(): void {
    this.form.reset({ fin: '', motivo: '' });
    this.submitted.set(false);
    this.submission.reset();
    this.removeFile();
  }
}
