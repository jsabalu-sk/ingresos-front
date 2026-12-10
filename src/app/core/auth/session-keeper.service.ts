import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, effect, inject } from '@angular/core';
import { SESSION, isTransientError } from '@core/config/session';
import { ApiError } from '@core/models';
import { ToastService } from '@core/services/toast.service';
import { AuthService } from './auth.service';

/**
 * Renovación silenciosa: renueva los tokens antes de que venza el de acceso, sin modal ni aviso.
 * La sesión solo termina al cerrar sesión o si el backend rechaza la renovación.
 */
@Injectable({ providedIn: 'root' })
export class SessionKeeperService {
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);
  private readonly document = inject(DOCUMENT);
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    // Cada vez que cambia el vencimiento (login, renovación, salida) se reprograma la próxima renovación.
    effect(() => this.schedule(this.auth.expiresAt()));

    // Con la pestaña en segundo plano el navegador frena los temporizadores: al volver se revisa el vencimiento.
    const onVisible = (): void => {
      if (this.document.visibilityState === 'visible' && this.auth.isExpiring()) this.renew();
    };
    this.document.addEventListener('visibilitychange', onVisible);
    inject(DestroyRef).onDestroy(() => {
      this.document.removeEventListener('visibilitychange', onVisible);
      clearTimeout(this.timer);
    });
  }

  /** Lo llama el arranque de la app (provideCore): inyectarlo deja corriendo la renovación. */
  start(): void {
    this.schedule(this.auth.expiresAt());
  }

  /** Cierra la sesión porque el backend ya no la acepta (renovación rechazada). */
  expire(): void {
    if (!this.auth.isAuthenticated()) return;
    this.auth.logout();
    this.toast.warning(SESSION.expiredMessage);
  }

  private schedule(expiresAt: number | null): void {
    clearTimeout(this.timer);
    if (expiresAt === null || !this.auth.isAuthenticated()) return;
    const wait = Math.max(0, expiresAt - Date.now() - SESSION.refreshAheadMs);
    this.timer = setTimeout(() => this.renew(), wait);
  }

  private renew(): void {
    if (!this.auth.isAuthenticated() || !this.auth.canRefresh()) return;
    this.auth.refresh().subscribe({
      error: (error: ApiError) => {
        if (!isTransientError(error.status)) return this.expire();
        // Sin conexión o servidor caído: se reintenta más tarde sin cerrar la sesión.
        clearTimeout(this.timer);
        this.timer = setTimeout(() => this.renew(), SESSION.retryMs);
      },
    });
  }
}
