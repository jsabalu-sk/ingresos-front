import { Observable, delay, of } from 'rxjs';
import { EntryHistoryEvent, ReviewTarget } from '../models/entry-request.model';
import { EntryHistoryRepository } from './entry-history.repository';

/** Sin servicio de historial (pendientes con backend 34): solo se muestra la creación. */
export class MockEntryHistoryRepository implements EntryHistoryRepository {
  list(_target: ReviewTarget): Observable<readonly EntryHistoryEvent[]> {
    const created: EntryHistoryEvent = {
      accion: 'Solicitud creada',
      usuario: null,
      fecha: null,
      comentario: 'Datos generales registrados.',
    };
    return of([created]).pipe(delay(300));
  }
}
