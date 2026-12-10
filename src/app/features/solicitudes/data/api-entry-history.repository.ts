import { inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { asList } from '@core/data/json-utils';
import { EntryHistoryEvent, ReviewTarget } from '../models/entry-request.model';
import { EntryHistoryRepository } from './entry-history.repository';
import { toEntryHistoryEvent } from './entry-mappers';

// Endpoint provisional: el backend aún no tiene historial (ver pendientes con backend).
export class ApiEntryHistoryRepository implements EntryHistoryRepository {
  private readonly api = inject(ApiService);

  list(target: ReviewTarget): Observable<readonly EntryHistoryEvent[]> {
    return this.api
      .get<unknown>('entry-trays/history', { entry_tray_id: target.trayId })
      .pipe(map((body) => asList(body).map(toEntryHistoryEvent)));
  }
}
