import { Injectable, computed, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { tenantResource } from '@core/tenant/tenant-resource';
import { EntryTypeConfig } from './entry-type.model';
import { EntryTypeRepository } from './entry-type.repository';

/** Tipos de ingreso de la empresa activa, compartidos por Nueva solicitud, Requisitos y Configuración. */
@Injectable({ providedIn: 'root' })
export class EntryTypeCatalog {
  private readonly repository = inject(EntryTypeRepository);

  readonly resource = tenantResource({ stream: () => this.repository.list() });
  readonly types = computed(() => this.resource.value() ?? []);

  /** Configuración del tipo de ingreso, o undefined si no existe. */
  find(value: string | null | undefined): EntryTypeConfig | undefined {
    return this.types().find((t) => t.value === value);
  }

  save(type: EntryTypeConfig): Observable<void> {
    return this.repository.save(type).pipe(tap(() => this.resource.reload()));
  }

  reset(value: string): Observable<void> {
    return this.repository.reset(value).pipe(tap(() => this.resource.reload()));
  }
}
