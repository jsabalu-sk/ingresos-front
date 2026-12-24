import { inject } from '@angular/core';
import { CanDeactivateFn } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';

/** Página que puede pedir confirmación antes de salir. */
export interface ConfirmsLeave {
  /** true = salir; false = quedarse. */
  confirmLeave(): boolean | Promise<boolean>;
}

/** Pregunta a la página antes de salir; sin sesión (cerrada o vencida) deja pasar. */
export const leaveGuard: CanDeactivateFn<ConfirmsLeave> = (page) =>
  !inject(AuthService).isAuthenticated() || page.confirmLeave();
