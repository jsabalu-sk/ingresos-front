import { signal } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiError } from '@core/models';

/** Códigos HTTP cuyo mensaje del backend se muestra tal cual; 'all' = cualquiera. */
export type BackendMessageStatuses = readonly number[] | 'all';

export interface SubmitOptions<T> {
  /** Mensaje si el backend no envía uno que se pueda mostrar. */
  readonly fallbackError?: string | null;
  /** Códigos con mensaje del backend visible (por defecto, solo 400). */
  readonly backendStatuses?: BackendMessageStatuses;
  /** Mensaje propio según el error; reemplaza a `fallbackError` y `backendStatuses`. */
  readonly errorMessage?: (error: ApiError) => string | null;
  readonly onSuccess?: (result: T) => void;
  /** Para avisos extra (un toast, por ejemplo). */
  readonly onError?: (error: ApiError) => void;
}

/** Mensaje de un guardado fallido: el del backend si su código está en `statuses`; si no, el de respaldo. */
export function submitErrorMessage(
  error: ApiError,
  fallback: string | null = null,
  statuses: BackendMessageStatuses = [400],
): string | null {
  const visible = statuses === 'all' || statuses.includes(error.status);
  return visible && error.message ? error.message : fallback;
}

/** Estado de un guardado (en curso y mensaje de error) para formularios y modales. */
export class SubmitState {
  private readonly savingState = signal(false);
  private readonly errorState = signal<string | null>(null);

  readonly saving = this.savingState.asReadonly();
  readonly errorText = this.errorState.asReadonly();

  // Vuelve al estado inicial (al abrir un modal, por ejemplo).
  reset(): void {
    this.savingState.set(false);
    this.errorState.set(null);
  }

  // Muestra un error propio del formulario (o lo limpia con null).
  setError(text: string | null): void {
    this.errorState.set(text);
  }

  // Ejecuta la petición si no hay otra en curso y actualiza el estado.
  run<T>(request: Observable<T>, options: SubmitOptions<T> = {}): void {
    if (this.savingState()) return;
    this.savingState.set(true);
    this.errorState.set(null);
    request.subscribe({
      next: (result) => {
        this.savingState.set(false);
        options.onSuccess?.(result);
      },
      error: (error: ApiError) => {
        this.savingState.set(false);
        this.errorState.set(
          options.errorMessage
            ? options.errorMessage(error)
            : submitErrorMessage(error, options.fallbackError ?? null, options.backendStatuses),
        );
        options.onError?.(error);
      },
    });
  }
}
