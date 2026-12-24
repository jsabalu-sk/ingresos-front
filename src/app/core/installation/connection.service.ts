import { DOCUMENT, Injectable, inject, signal } from '@angular/core';

/** Indica si el equipo tiene conexión de red. */
@Injectable({ providedIn: 'root' })
export class ConnectionService {
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly _online = signal(this.window?.navigator.onLine !== false);
  readonly online = this._online.asReadonly();

  constructor() {
    this.window?.addEventListener('online', () => this._online.set(true));
    this.window?.addEventListener('offline', () => this._online.set(false));
  }
}
