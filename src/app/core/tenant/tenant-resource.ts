import { ResourceStatus, Signal, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { Id } from '@core/models';
import { TenantService } from './tenant.service';

export interface TenantResourceOptions<T, P> {
  /** Si devuelve undefined, el recurso queda en espera (no pide nada). */
  readonly params?: () => P;
  readonly stream: (params: Exclude<P, undefined>, tenantId: Id) => Observable<T>;
}

/** Recurso de solo lectura cuyo `value()` nunca lanza: da undefined mientras carga o si falló. */
export interface TenantResource<T> {
  readonly value: Signal<T | undefined>;
  readonly status: Signal<ResourceStatus>;
  readonly error: Signal<Error | undefined>;
  readonly isLoading: Signal<boolean>;
  hasValue(): boolean;
  reload(): boolean;
}

/** Carga datos de la empresa activa y los recarga al cambiar de empresa o de parámetros. */
export function tenantResource<T, P = void>(
  options: TenantResourceOptions<T, P>,
): TenantResource<T> {
  const tenants = inject(TenantService);
  // Memorizado: si el parámetro no cambia de valor (p. ej. el mismo id tras recargar el detalle), no se vuelve a pedir.
  const current = computed(() => options.params?.());
  const ref = rxResource({
    params: () => {
      const tenantId = tenants.currentId();
      if (!tenantId) return undefined;
      if (!options.params) return { tenantId, params: undefined as Exclude<P, undefined> };
      const params = current();
      return params === undefined
        ? undefined
        : { tenantId, params: params as Exclude<P, undefined> };
    },
    stream: ({ params }) => options.stream(params.params, params.tenantId),
  });
  // El value() de Angular lanza cuando el recurso está en error; aquí devuelve undefined.
  return {
    value: computed(() => (ref.hasValue() ? ref.value() : undefined)),
    status: ref.status,
    error: ref.error,
    isLoading: ref.isLoading,
    hasValue: () => ref.hasValue(),
    reload: () => ref.reload(),
  };
}
