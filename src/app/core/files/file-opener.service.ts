import { Injectable, inject, signal } from '@angular/core';
import { errorStatus } from '@core/api/http-error';
import { ToastService } from '@core/services/toast.service';
import { FileRepository } from './file.repository';
import { openBlobInNewTab } from './open-blob';

/** "Ver archivo": descarga con la sesión, lo abre en otra pestaña y avisa si falla. */
@Injectable({ providedIn: 'root' })
export class FileOpenerService {
  private readonly files = inject(FileRepository);
  private readonly toast = inject(ToastService);

  /** Clave del archivo que se está abriendo (para mostrar el botón cargando). */
  readonly opening = signal<string | null>(null);

  open(storageKey: string | null | undefined): void {
    if (!storageKey || this.opening()) return;
    this.opening.set(storageKey);
    this.files.download(storageKey).subscribe({
      next: (blob) => {
        this.opening.set(null);
        openBlobInNewTab(blob);
      },
      error: (error: unknown) => {
        this.opening.set(null);
        this.toast.error(
          errorStatus(error) === 404
            ? 'El archivo no está disponible en el servidor.'
            : 'No se pudo abrir el archivo. Inténtalo de nuevo.',
        );
      },
    });
  }
}
