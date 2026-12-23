import { Injectable, inject } from '@angular/core';
import { Observable, concatMap, forkJoin, from, map, of, switchMap, toArray } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { Id } from '@core/models';
import {
  CreateDocumentConfigDto,
  UpdateDocumentConfigOrderDto,
  UpdateDocumentConfigRequiredDto,
  changedRequired,
  movedRequirements,
  newRequirements,
  toCreateDocumentConfigDto,
  toEntryRequirements,
} from './document-config-mappers';
import { EntryRequirement, EntryTypeConfig } from './entry-type.model';
import { CreateReasonDto, newMotives, toMotives } from './reason-mappers';
import { LocalEntryTypeRepository } from './local-entry-type.repository';

const RESOURCE = 'mantainer/document-config';
const REASONS = 'mantainer/reason';

function documentPath(id: Id): string {
  return `${RESOURCE}/${encodeURIComponent(String(id))}`;
}

/** Ejecuta una petición por elemento, una tras otra, y avisa al terminar (también si no hay ninguna). */
function inOrder<T>(
  items: readonly T[],
  request: (item: T) => Observable<unknown>,
): Observable<void> {
  return from(items).pipe(
    concatMap(request),
    toArray(),
    map(() => undefined),
  );
}

/** Datos del tipo que no vienen del backend (sin documentos ni motivos). */
function baseOf(type: EntryTypeConfig): EntryTypeConfig {
  return {
    value: type.value,
    label: type.label,
    description: type.description,
    sections: type.sections,
    completedBy: type.completedBy,
    requirements: [],
  };
}

/**
 * Documentos requeridos (`mantainer/document-config`) y motivos (`mantainer/reason`) desde el backend. El resto del tipo
 * (nombre, descripción, secciones, quién completa) sigue en este navegador. De un documento guardado el backend permite
 * quitarlo, cambiar Obligatorio y su orden (no nombre ni categoría); los motivos solo se crean.
 */
@Injectable({ providedIn: 'root' })
export class EntryTypeRepository {
  private readonly api = inject(ApiService);
  private readonly local = inject(LocalEntryTypeRepository);

  /** Tipos sin documentos ni motivos (no consulta el backend): nombre, secciones, quién completa. */
  // Sin llamadas: documentos y motivos locales se quitan porque los válidos están en el backend.
  list(): Observable<readonly EntryTypeConfig[]> {
    return this.local.list().pipe(map((types) => types.map(baseOf)));
  }

  /** Un tipo completo, con documentos y motivos; null si no existe. */
  // Documentos y, si el tipo muestra la sección Motivo, motivos: solo de este tipo.
  get(value: string): Observable<EntryTypeConfig | null> {
    return this.local.list().pipe(
      map((types) => types.find((t) => t.value === value)),
      switchMap((type) =>
        type
          ? forkJoin({
              requirements: this.requirements(type.value),
              motives: type.sections.motive ? this.motives(type.value) : of(undefined),
            }).pipe(
              map(({ requirements, motives }) => ({
                ...baseOf(type),
                requirements,
                ...(motives && { motives }),
              })),
            )
          : of(null),
      ),
    );
  }

  /**
   * Guarda lo local y aplica en el backend, en este orden: documentos quitados (`removedIds`), Obligatorio, documentos
   * nuevos, orden y motivos nuevos. Compara con lo guardado, así que se puede reintentar si quedó a medias.
   */
  save(type: EntryTypeConfig, removedIds: readonly Id[] = []): Observable<void> {
    return this.local.save(baseOf(type)).pipe(
      switchMap(() => this.requirements(type.value)),
      switchMap((saved) => {
        const removed = saved.filter((r) => r.id !== undefined && removedIds.includes(r.id));
        const kept = saved.filter((r) => !removed.includes(r));
        return inOrder(removed, (r) => this.api.delete<unknown>(documentPath(r.id!))).pipe(
          switchMap(() =>
            inOrder(changedRequired(type.requirements, kept), ({ id, required }) =>
              this.api.patch<unknown, UpdateDocumentConfigRequiredDto>(
                `${documentPath(id)}/required`,
                { required },
              ),
            ),
          ),
          switchMap(() =>
            inOrder(newRequirements(type.requirements, kept), (r) =>
              this.api.post<unknown, CreateDocumentConfigDto>(
                RESOURCE,
                toCreateDocumentConfigDto(type.value, r),
              ),
            ),
          ),
        );
      }),
      switchMap(() => this.requirements(type.value)),
      switchMap((saved) =>
        inOrder(movedRequirements(type.requirements, saved), ({ id, order }) =>
          this.api.patch<unknown, UpdateDocumentConfigOrderDto>(`${documentPath(id)}/order`, {
            order_index: order,
          }),
        ),
      ),
      switchMap(() => (type.sections.motive ? this.saveMotives(type) : of(undefined))),
    );
  }

  /** Solo vuelve lo local a los valores iniciales; los documentos del backend no cambian. */
  reset(value: string): Observable<void> {
    return this.local.reset(value);
  }

  // GET ?entry_type=: documentos del tipo, en orden.
  private requirements(entryType: string): Observable<readonly EntryRequirement[]> {
    return this.api
      .get<unknown>(RESOURCE, { entry_type: entryType })
      .pipe(map((body) => toEntryRequirements(body)));
  }

  /** Solo los motivos del tipo (Nueva solicitud). */
  // GET mantainer/reason?entry_type=: motivos del tipo (el backend solo los acepta en las visitas).
  motives(entryType: string): Observable<readonly string[]> {
    return this.api
      .get<unknown>(REASONS, { entry_type: entryType })
      .pipe(map((body) => toMotives(body)));
  }

  // POST { entry_type, reason_description } por cada motivo que el backend aún no tiene, uno tras otro.
  private saveMotives(type: EntryTypeConfig): Observable<void> {
    return this.motives(type.value).pipe(
      switchMap((saved) =>
        inOrder(newMotives(type.motives ?? [], saved), (motive) =>
          this.api.post<unknown, CreateReasonDto>(REASONS, {
            entry_type: type.value,
            reason_description: motive,
          }),
        ),
      ),
    );
  }
}
