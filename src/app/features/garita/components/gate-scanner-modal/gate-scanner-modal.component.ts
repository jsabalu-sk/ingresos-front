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
import { describeCamera, focusAt, openCamera, visibleFrame } from '../../data/camera';
import { CodeReader, ReadCode, loadCodeReader } from '../../data/code-reader';
import { dniFromCode, isTrustedFormat, maskCode } from '../../data/dni-code';

/** Pausa entre lecturas de la cámara. */
const SCAN_INTERVAL_MS = 80;

/** Giros que se prueban por turnos: un código de barras inclinado más de unos 15° no se lee. */
const ANGLES = [0, 25, 0, -25];

/** Sin leer nada en este tiempo, se muestran los datos de la cámara. */
const HELP_AFTER_MS = 8000;

/** Mensaje según por qué no se pudo abrir la cámara o cargar el lector. */
function cameraError(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError')
    return 'No hay permiso para usar la cámara. Actívalo en el navegador y vuelve a intentarlo.';
  if (name === 'NotFoundError') return 'Este equipo no tiene cámara. Escribe el número del DNI.';
  if (name === 'NotReadableError')
    return 'Otra aplicación está usando la cámara. Ciérrala e inténtalo de nuevo.';
  return 'No se pudo abrir la cámara. Escribe el número del DNI.';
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
  /** Datos de la cámara, si tarda en leer. */
  protected readonly cameraInfo = signal<string | null>(null);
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
  private frames = 0;
  private startedAt = 0;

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
      this.startedAt = Date.now();
      void this.scan(read);
    } catch (error) {
      if (!this.stopped) this.fail(error);
    }
  }

  private async scan(read: CodeReader): Promise<void> {
    try {
      const image = visibleFrame(
        this.video().nativeElement,
        this.canvas,
        ANGLES[this.frames++ % ANGLES.length],
      );
      const dni = image ? this.dniOf(await read(image)) : null;
      if (this.stopped) return;
      if (dni && dni === this.previous) return this.finish(dni);
      // Un cuadro borroso entre dos lecturas no obliga a empezar de nuevo.
      this.previous = dni ?? this.previous;
      if (this.stream && !this.cameraInfo() && Date.now() - this.startedAt > HELP_AFTER_MS) {
        this.cameraInfo.set(describeCamera(this.stream));
      }
      this.timer = setTimeout(() => void this.scan(read), SCAN_INTERVAL_MS);
    } catch (error) {
      if (!this.stopped) this.fail(error);
    }
  }

  /** Tocar el video enfoca en ese punto. */
  protected onTap(event: MouseEvent): void {
    if (!this.stream || this.stopped) return;
    const video = this.video().nativeElement;
    const { left, top, width, height } = video.getBoundingClientRect();
    // El video se recorta para llenar el recuadro: se pasa del punto visible al de la imagen completa.
    const scale = Math.max(width / video.videoWidth, height / video.videoHeight);
    void focusAt(this.stream, {
      x: 0.5 + (event.clientX - left - width / 2) / (video.videoWidth * scale),
      y: 0.5 + (event.clientY - top - height / 2) / (video.videoHeight * scale),
    });
  }

  /** DNI de los códigos leídos; null si no hay o si hay más de uno (no se sabe cuál marcar). */
  private dniOf(codes: readonly ReadCode[]): string | null {
    const found = new Set(
      codes
        .filter(({ format }) => isTrustedFormat(format))
        .map(({ text }) => dniFromCode(text))
        .filter((dni) => dni !== null),
    );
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
