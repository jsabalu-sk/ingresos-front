import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { toEntryRequirements } from '@core/entry-types/document-config-mappers';
import { Id } from '@core/models';
import { EntryRequirement } from '../models';

/** Solicitud de la que se piden los requisitos (su bandeja). */
export interface EntryRequirementQuery {
  readonly trayId: Id;
}

/** Requisitos documentales que pide una solicitud. */
@Injectable({ providedIn: 'root' })
export class EntryRequirementRepository {
  private readonly api = inject(ApiService);

  // GET entry-trays/requirements?entry_tray_id=
  list(query: EntryRequirementQuery): Observable<readonly EntryRequirement[]> {
    return this.api
      .get<unknown>('entry-trays/requirements', { entry_tray_id: String(query.trayId) })
      .pipe(map((body) => toEntryRequirements(body)));
  }
}
