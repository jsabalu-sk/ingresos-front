import { DOCUMENT, Injectable, inject, signal } from '@angular/core';
import { appBuild } from './app-build';

const CHECK_INTERVAL_MS = 30 * 60_000;
/** Pausa mínima entre revisiones al volver a la app. */
const MIN_PAUSE_MS = 60_000;

/** Detecta que se publicó otra versión mientras la app seguía abierta. */
@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private readonly document = inject(DOCUMENT);
  private lastCheck = Date.now();

  private readonly _available = signal(false);
  readonly available = this._available.asReadonly();

  /** Registra el service worker y revisa la versión cada cierto tiempo y al volver a la app. */
  start(): void {
    globalThis.navigator?.serviceWorker
      ?.register('/sw.js')
      .catch((error: unknown) => console.warn('[app] No se pudo registrar sw.js', error));

    this.document.addEventListener('visibilitychange', () => {
      if (this.document.visibilityState === 'visible') void this.check();
    });
    setInterval(() => void this.check(), CHECK_INTERVAL_MS);
  }

  /** Abre la versión nueva. */
  apply(): void {
    this.document.defaultView?.location.reload();
  }

  /** Oculta el aviso hasta la siguiente revisión programada. */
  postpone(): void {
    this.lastCheck = Date.now() + CHECK_INTERVAL_MS - MIN_PAUSE_MS;
    this._available.set(false);
  }

  private async check(): Promise<void> {
    if (this._available() || Date.now() - this.lastCheck < MIN_PAUSE_MS) return;
    this.lastCheck = Date.now();
    const current = this.currentBuild();
    if (!current) return;
    try {
      const response = await fetch('/', { cache: 'no-store' });
      const published = response.ok ? appBuild(await response.text()) : '';
      if (published && published !== current) this._available.set(true);
    } catch {
      // Sin conexión: se vuelve a revisar después.
    }
  }

  private currentBuild(): string {
    const files = this.document.querySelectorAll('script[src], link[rel="stylesheet"][href]');
    return appBuild(
      [...files].map((f) => f.getAttribute('src') ?? f.getAttribute('href')).join(' '),
    );
  }
}
