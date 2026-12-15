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
import { Observable, Subscription } from 'rxjs';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { DOCUMENT_UPLOAD_RULES, FileRepository, StoredFile } from '@core/files';
import { FormatService } from '@core/format/format.service';
import {
  ButtonComponent,
  FileDropComponent,
  ModalComponent,
  ProgressBarComponent,
} from '@shared/ui';

type Phase = 'empty' | 'uploading' | 'uploaded' | 'error' | 'saving';

/**
 * Carga o reemplazo de un documento: sube el archivo (`/files/upload`) y lo registra con `save`, que decide
 * dónde (requisito de la solicitud, de una persona o evidencia de una inducción).
 */
@Component({
  selector: 'app-upload-document-modal',
  imports: [ModalComponent, ButtonComponent, FileDropComponent, ProgressBarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './upload-document-modal.component.html',
})
export class UploadDocumentModalComponent {
  private readonly files = inject(FileRepository);
  private readonly format = inject(FormatService);

  readonly open = model(false);
  /** Qué se carga (ej. "Plan de trabajo · Obligatorio · de solicitud"). */
  readonly subject = input('');
  /** Reemplaza un documento ya cargado (cambia el título del modal). */
  readonly replacing = input(false);
  /** Tipos que ofrece el selector (vacío = todos) y cómo se nombran en la ayuda. */
  readonly accept = input<string>(DOCUMENT_UPLOAD_RULES.accept);
  readonly acceptLabel = input('Cualquier tipo de archivo');
  /** Registra el archivo subido; el modal se cierra cuando termina. */
  readonly save = input.required<(file: StoredFile) => Observable<unknown>>();
  readonly saved = output<void>();

  protected readonly rules = DOCUMENT_UPLOAD_RULES;
  protected readonly maxSize = this.format.fileSize(DOCUMENT_UPLOAD_RULES.maxBytes);
  protected readonly phase = signal<Phase>('empty');
  protected readonly percent = signal(0);
  protected readonly errorText = signal<string | null>(null);
  protected readonly fileLabel = signal('');
  protected readonly texts = computed(() =>
    this.replacing() ? MODAL_TEXTS.replaceDocument : MODAL_TEXTS.uploadDocument,
  );
  protected readonly busy = computed(
    () => this.phase() === 'uploading' || this.phase() === 'saving',
  );

  private lastFile: File | null = null;
  private stored: StoredFile | null = null;
  private running: Subscription | null = null;

  constructor() {
    // Cada vez que se abre empieza vacío.
    effect(() => {
      if (this.open()) this.reset();
    });
    inject(DestroyRef).onDestroy(() => this.running?.unsubscribe());
  }

  /** Valida y sube el archivo apenas se elige. */
  protected start(file: File): void {
    this.errorText.set(null);
    if (file.size > this.rules.maxBytes) {
      this.phase.set('empty');
      this.errorText.set(`El archivo supera el tamaño máximo de ${this.maxSize}.`);
      return;
    }
    this.lastFile = file;
    this.stored = null;
    this.fileLabel.set(`${file.name} · ${this.format.fileSize(file.size)}`);
    this.percent.set(0);
    this.phase.set('uploading');
    this.running?.unsubscribe();
    this.running = this.files.upload(file).subscribe({
      next: (event) => {
        if (event.kind === 'progress') this.percent.set(event.percent);
        else {
          this.stored = event.file;
          this.phase.set('uploaded');
        }
      },
      error: () => this.phase.set('error'),
    });
  }

  protected retry(): void {
    if (this.lastFile) this.start(this.lastFile);
  }

  /** Registra el archivo subido con `save`. */
  protected confirm(): void {
    if (!this.stored || this.phase() !== 'uploaded') return;
    this.phase.set('saving');
    this.running = this.save()(this.stored).subscribe({
      next: () => {
        this.saved.emit();
        this.open.set(false);
      },
      error: () => {
        this.phase.set('uploaded');
        this.errorText.set('No se pudo guardar el documento. Inténtalo de nuevo.');
      },
    });
  }

  protected close(): void {
    this.running?.unsubscribe();
    this.open.set(false);
  }

  private reset(): void {
    this.running?.unsubscribe();
    this.lastFile = null;
    this.stored = null;
    this.phase.set('empty');
    this.percent.set(0);
    this.errorText.set(null);
    this.fileLabel.set('');
  }
}
