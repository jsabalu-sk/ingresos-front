import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { toEntryRequirements } from '@core/entry-types/document-config-mappers';
import { EntryRequirement } from '../models/entry-request.model';
import { EntryRequirementQuery, EntryRequirementRepository } from './entry-requirement.repository';

@Injectable()
export class ApiEntryRequirementRepository implements EntryRequirementRepository {
  private readonly api = inject(ApiService);

  // GET entry-trays/requirements?entry_tray_id=
  list(query: EntryRequirementQuery): Observable<readonly EntryRequirement[]> {
    return this.api
      .get<unknown>('entry-trays/requirements', { entry_tray_id: String(query.trayId) })
      .pipe(map((body) => toEntryRequirements(body)));
  }
}
