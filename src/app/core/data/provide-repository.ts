import { AbstractType, Provider, Type, inject } from '@angular/core';
import type { AppConfig } from '@core/config/app-config.model';
import { APP_CONFIG } from '@core/config/app-config.token';
import type { DataSource } from '@core/config/data-sources';

export interface RepositoryImplementations<T> {
  readonly source: DataSource;
  readonly api: Type<T>;
  readonly mock: Type<T>;
}

/** Indica si la fuente de datos usa la implementación simulada. */
export function usesMock(config: AppConfig, source: DataSource): boolean {
  return config.mockOverrides?.[source] ?? config.useMock;
}

/** Registra un repositorio con su implementación real o simulada según la configuración. */
export function provideRepository<T>(
  token: AbstractType<T>,
  impl: RepositoryImplementations<T>,
): Provider {
  return {
    provide: token,
    useFactory: (): T => {
      const Implementation = usesMock(inject(APP_CONFIG), impl.source) ? impl.mock : impl.api;
      return new Implementation();
    },
  };
}
