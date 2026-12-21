import { Injectable, inject } from '@angular/core';
import { Observable, concatMap, forkJoin, from, map, of, switchMap, toArray } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import {
  CreateDocumentConfigDto,
  UpdateDocumentConfigOrderDto,
  toCreateDocumentConfigDto,
  requirementNameKey,
  toEntryRequirements,
} from './document-config-mappers';
import { EntryRequirement, EntryTypeConfig } from './entry-type.model';
import { CreateReasonDto, newMotives, toMotives } from './reason-mappers';
import { LocalEntryTypeRepository } from './local-entry-type.repository';

const RESOURCE = 'mantainer/document-config';
const REASONS = 'mantainer/reason';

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
 * (nombre, descripción, secciones, quién completa) sigue en este navegador. El backend no permite quitar ni editar documentos ni motivos ya creados: solo crear (y reordenar documentos).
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

  /** Guarda lo local, crea en el backend los documentos y motivos nuevos y aplica el orden de los documentos. */
  save(type: EntryTypeConfig): Observable<void> {
    return this.local.save(baseOf(type)).pipe(
      switchMap(() => this.requirements(type.value)),
      switchMap((saved) => {
        const names = new Set(saved.map((r) => requirementNameKey(r.name)));
        return this.createAll(
          type.value,
          type.requirements.filter((r) => !names.has(requirementNameKey(r.name))),
        );
      }),
      switchMap(() => this.requirements(type.value)),
      switchMap((saved) => this.reorder(type.requirements, saved)),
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
      switchMap((saved) => from(newMotives(type.motives ?? [], saved))),
      concatMap((motive) =>
        this.api.post<unknown, CreateReasonDto>(REASONS, {
          entry_type: type.value,
          reason_description: motive,
        }),
      ),
      toArray(),
      map(() => undefined),
    );
  }

  // POST { entry_type, category, type_document, required }, uno tras otro (el backend asigna el orden).
  private createAll(entryType: string, requirements: readonly EntryRequirement[]): Observable<void> {
    return from(requirements).pipe(
      concatMap((r) =>
        this.api.post<unknown, CreateDocumentConfigDto>(
          RESOURCE,
          toCreateDocumentConfigDto(entryType, r),
        ),
      ),
      toArray(),
      map(() => undefined),
    );
  }

  /**
   * PATCH /{id}/order { order_index } solo a los documentos cuyo `order_index` guardado no es su posición en el
   * formulario (desde 1). Si nadie se movió, no envía nada.
   */
  private reorder(
    wanted: readonly EntryRequirement[],
    saved: readonly EntryRequirement[],
  ): Observable<void> {
    const position = (r: EntryRequirement) =>
      wanted.findIndex((w) => requirementNameKey(w.name) === requirementNameKey(r.name));
    const moved = saved
      .filter((r) => r.id !== undefined && position(r) >= 0)
      .map((r) => ({ id: r.id, order: position(r) + 1, current: r.order }))
      .filter((r) => r.order !== r.current)
      .sort((a, b) => a.order - b.order);
    return from(moved).pipe(
      concatMap((r) =>
        this.api.patch<unknown, UpdateDocumentConfigOrderDto>(
          `${RESOURCE}/${encodeURIComponent(String(r.id))}/order`,
          { order_index: r.order },
        ),
      ),
      toArray(),
      map(() => undefined),
    );
  }
}
