import { DOCUMENT, Injectable, inject, signal } from '@angular/core';

/** Evento de Chrome, Edge y Android; aún no está en los tipos del navegador. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

/** `prompt`: el navegador la instala; `steps`: iPhone o iPad, se hace a mano; `none`: instalada o no disponible. */
export type InstallMode = 'prompt' | 'steps' | 'none';

/** Instalación de la app en el celular o la computadora. */
@Injectable({ providedIn: 'root' })
export class AppInstallService {
  private readonly window = inject(DOCUMENT).defaultView;
  private promptEvent: InstallPromptEvent | null = null;

  private readonly _mode = signal<InstallMode>('none');
  readonly mode = this._mode.asReadonly();

  /** Debe llamarse al arrancar: el navegador avisa una sola vez que se puede instalar. */
  start(): void {
    const window = this.window;
    if (!window || isInstalled(window)) return;
    if (isAppleMobile(window.navigator)) this._mode.set('steps');

    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.promptEvent = event as InstallPromptEvent;
      this._mode.set('prompt');
    });
    window.addEventListener('appinstalled', () => this.clear());
  }

  /** Abre la instalación del navegador (debe venir de un clic). El aviso sirve una sola vez. */
  async install(): Promise<void> {
    const event = this.promptEvent;
    this.clear();
    await event?.prompt();
  }

  private clear(): void {
    this.promptEvent = null;
    this._mode.set('none');
  }
}

function isInstalled(window: Window): boolean {
  const { standalone } = window.navigator as Navigator & { standalone?: boolean };
  return standalone === true || !!window.matchMedia?.('(display-mode: standalone)').matches;
}

/** iPhone o iPad; el iPad se presenta como Mac, pero con pantalla táctil. */
export function isAppleMobile(navigator: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>): boolean {
  const { userAgent, maxTouchPoints } = navigator;
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}
