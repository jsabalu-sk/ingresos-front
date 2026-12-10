import { Observable } from 'rxjs';
import { EntryHistoryEvent, ReviewTarget } from '../models/entry-request.model';

export abstract class EntryHistoryRepository {
  /** Eventos de la solicitud, del más reciente al más antiguo. */
  abstract list(target: ReviewTarget): Observable<readonly EntryHistoryEvent[]>;
}
