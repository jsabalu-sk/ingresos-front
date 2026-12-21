import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  inject,
  isDevMode,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MODAL_TEXTS } from '@core/config/modal-texts';
import { ModalComponent } from '@shared/ui';
import { CodeReader, loadCodeReader } from '../../data/code-reader';
import { dniFromCode } from '../../data/dni-code';

/** Pausa entre lecturas de la cámara. */
const SCAN_INTERVAL_MS = 150;

/** Cámara trasera si existe, con resolución suficiente para el código de barras. */
const CAMERA: MediaStreamConstraints = {
  video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
};

/** Mensaje según por qué no se pudo abrir la cámara o cargar el lector. */
function cameraError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError')
    return 'No hay permiso para usar la cámara. Actívalo en el navegador y vuelve a intentarlo.';
  if (name === 'NotFoundError') return 'Este equipo no tiene cámara. Escribe el número del DNI.';
  if (name === 'NotReadableError') return 'Otra aplicación está usando la cámara. Ciérrala e inténtalo de nuevo.';
  return 'No se pudo abrir el escáner. Escribe el número del DNI.';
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
  protected readonly showCode = isDevMode();
  protected readonly ready = signal(false);
  protected readonly error = signal<string | null>(null);
  /** Último código leído sin un DNI reconocible. */
  protected readonly unreadable = signal<string | null>(null);

  private readonly video = viewChild.required<ElementRef<HTMLVideoElement>>('video');
  private readonly canvas = document.createElement('canvas');
  private stream?: MediaStream;
  private timer?: ReturnType<typeof setTimeout>;
  private stopped = false;
  /** Número de la lectura anterior: se acepta al leerlo dos veces seguidas. */
  private previous: string | null = null;

  constructor() {
    afterNextRender(() => void this.start());
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  private async start(): Promise<void> {
    try {
      // Sin HTTPS (salvo localhost) el navegador no expone la cámara.
      if (!navigator.mediaDevices) throw new Error('Cámara no disponible');
      const stream = await navigator.mediaDevices.getUserMedia(CAMERA);
      this.stream = stream;
      // Se cerró mientras se pedía el permiso.
      if (this.stopped) return this.stop();
      const video = this.video().nativeElement;
      video.srcObject = stream;
      const read = await loadCodeReader();
      if (this.stopped) return;
      await video.play();
      this.ready.set(true);
      void this.scan(read);
    } catch (error) {
      if (this.stopped) return;
      this.fail(error);
    }
  }

  private async scan(read: CodeReader): Promise<void> {
    try {
      const image = this.frame();
      const codes = image ? await read(image) : [];
      if (this.stopped) return;
      if (this.accept(codes)) return;
      this.timer = setTimeout(() => void this.scan(read), SCAN_INTERVAL_MS);
    } catch (error) {
      if (!this.stopped) this.fail(error);
    }
  }

  /** Emite el DNI si se leyó igual dos veces seguidas. */
  private accept(codes: readonly string[]): boolean {
    if (!codes.length) return false;
    const found = new Set(codes.map(dniFromCode).filter((dni) => dni !== null));
    // Dos DNI a la vista: no se sabe cuál marcar.
    const dni = found.size === 1 ? [...found][0] : null;
    this.unreadable.set(found.size ? null : codes[0]);
    if (dni && dni === this.previous) {
      this.stop();
      this.scanned.emit(dni);
      return true;
    }
    this.previous = dni;
    return false;
  }

  /** Imagen actual de la cámara, o null si aún no hay. */
  private frame(): ImageData | null {
    const { videoWidth: width, videoHeight: height } = this.video().nativeElement;
    if (!width || !height) return null;
    this.canvas.width = width;
    this.canvas.height = height;
    const context = this.canvas.getContext('2d', { willReadFrequently: true });
    context?.drawImage(this.video().nativeElement, 0, 0);
    return context?.getImageData(0, 0, width, height) ?? null;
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
