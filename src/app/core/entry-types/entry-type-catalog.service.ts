import { Injectable, computed, inject } from '@angular/core';
import { Observable, finalize, tap } from 'rxjs';
import { Id } from '@core/models';
import { tenantResource } from '@core/tenant/tenant-resource';
import { EntryTypeConfig } from './entry-type.model';
import { EntryTypeRepository } from './entry-type.repository';

/**
 * Tipos de ingreso de la empresa activa, compartidos por Nueva solicitud, Requisitos y Configuración. `types` no trae
 * documentos ni motivos (no consulta el backend): para eso, `get` o `motives` del tipo que se necesite.
 */
@Injectable({ providedIn: 'root' })
export class EntryTypeCatalog {
  private readonly repository = inject(EntryTypeRepository);

  readonly resource = tenantResource({ stream: () => this.repository.list() });
  readonly types = computed(() => this.resource.value() ?? []);

  /** Configuración del tipo de ingreso (sin documentos ni motivos), o undefined si no existe. */
  find(value: string | null | undefined): EntryTypeConfig | undefined {
    return this.types().find((t) => t.value === value);
  }

  /** Tipo completo, con documentos y motivos del backend; null si no existe. */
  get(value: string): Observable<EntryTypeConfig | null> {
    return this.repository.get(value);
  }

  motives(value: string): Observable<readonly string[]> {
    return this.repository.motives(value);
  }

  /** Recarga aunque falle: el guardado puede quedar a medias (p. ej. algunos documentos ya creados). */
  save(type: EntryTypeConfig, removedIds: readonly Id[] = []): Observable<void> {
    return this.repository.save(type, removedIds).pipe(finalize(() => this.resource.reload()));
  }

  reset(value: string): Observable<void> {
    return this.repository.reset(value).pipe(tap(() => this.resource.reload()));
  }
}
