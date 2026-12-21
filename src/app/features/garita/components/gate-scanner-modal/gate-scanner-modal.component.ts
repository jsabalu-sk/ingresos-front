import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { ModalComponent } from '@shared/ui';
import { openCamera, photoImages, visibleFrame } from '../../data/camera';
import { CodeReader, ReadCode, loadCodeReader } from '../../data/code-reader';
import { dniFromCode, maskCode } from '../../data/dni-code';

/** Pausa entre lecturas de la cámara. */
const SCAN_INTERVAL_MS = 150;

/** Mensaje según por qué no se pudo abrir la cámara o cargar el lector. */
function cameraError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError')
    return 'No hay permiso para usar la cámara. Actívalo en el navegador o toma una foto.';
  if (name === 'NotFoundError') return 'Este equipo no tiene cámara. Escribe el número del DNI.';
  if (name === 'NotReadableError')
    return 'Otra aplicación está usando la cámara. Ciérrala e inténtalo de nuevo.';
  return 'No se pudo abrir la cámara. Toma una foto o escribe el número del DNI.';
}

/** Lee con la cámara el código del DNI y emite su número. Se crea al abrir y suelta la cámara al cerrar. */
@Component({
  selector: 'app-gate-scanner-modal',
  imports: [ModalComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './gate-scanner-modal.component.html',
})
export class GateScannerModalComponent {
  readonly scanned = output<string>();
  readonly closed = output<void>();

  protected readonly modals = MODAL_TEXTS;
  protected readonly ready = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly readingPhoto = signal(false);
  protected readonly photoError = signal<string | null>(null);
  /** Formato y forma (sin datos) del último código leído sin un DNI reconocible. */
  protected readonly unreadable = signal<string | null>(null);

  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private readonly canvas = document.createElement('canvas');
  private stream?: MediaStream;
  private timer?: ReturnType<typeof setTimeout>;
  /** Cámara detenida (cerrado, leído o con error). */
  private stopped = false;
  /** Ya se emitió el DNI o se cerró el modal: se ignora cualquier lectura pendiente. */
  private done = false;
  /** Número de la lectura anterior: se acepta al leerlo dos veces seguidas. */
  private previous: string | null = null;

  constructor() {
    afterNextRender(() => void this.start());
    inject(DestroyRef).onDestroy(() => {
      this.done = true;
      this.stop();
    });
  }

  private async start(): Promise<void> {
    try {
      this.stream = await openCamera();
      // Se cerró mientras se pedía el permiso.
      if (this.stopped) return this.stop();
      const video = this.video().nativeElement;
      video.srcObject = this.stream;
      const read = await loadCodeReader();
      if (this.stopped) return;
      await video.play();
      this.ready.set(true);
      void this.scan(read);
    } catch (error) {
      if (!this.stopped) this.fail(error);
    }
  }

  private async scan(read: CodeReader): Promise<void> {
    try {
      const image = visibleFrame(this.video().nativeElement, this.canvas);
      const dni = image ? this.dniOf(await read(image)) : null;
      if (this.stopped) return;
      if (dni && dni === this.previous) return this.finish(dni);
      // Un cuadro borroso entre dos lecturas no obliga a empezar de nuevo.
      this.previous = dni ?? this.previous;
      this.timer = setTimeout(() => void this.scan(read), SCAN_INTERVAL_MS);
    } catch (error) {
      if (!this.stopped) this.fail(error);
    }
  }

  /** Foto con la cámara del móvil: enfoca mejor que el video. */
  protected async onPhoto(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file || this.readingPhoto()) return;
    this.readingPhoto.set(true);
    this.photoError.set(null);
    try {
      const read = await loadCodeReader();
      const codes: ReadCode[] = [];
      for (const image of await photoImages(file, document.createElement('canvas'))) {
        codes.push(...(await read(image)));
      }
      if (this.done) return;
      const dni = this.dniOf(codes);
      if (dni) return this.finish(dni);
      if (!codes.length) {
        this.photoError.set(
          'No se encontró un código en la foto. Acércate más y evita los reflejos.',
        );
      }
    } catch {
      this.photoError.set('No se pudo leer la foto. Inténtalo de nuevo o escribe el número.');
    } finally {
      this.readingPhoto.set(false);
    }
  }

  /** DNI de los códigos leídos; null si no hay o si hay más de uno (no se sabe cuál marcar). */
  private dniOf(codes: readonly ReadCode[]): string | null {
    const found = new Set(codes.map(({ text }) => dniFromCode(text)).filter((dni) => dni !== null));
    if (codes.length) {
      const [{ format, text }] = codes;
      this.unreadable.set(found.size ? null : `${format} · ${maskCode(text)}`);
    }
    return found.size === 1 ? [...found][0] : null;
  }

  private finish(dni: string): void {
    if (this.done) return;
    this.done = true;
    this.stop();
    this.scanned.emit(dni);
  }

  private fail(error: unknown): void {
    this.stop();
    this.error.set(cameraError(error));
  }

  private stop(): void {
    this.stopped = true;
    clearTimeout(this.timer);
    this.stream?.getTracks().forEach((track) => track.stop());
  }
}
