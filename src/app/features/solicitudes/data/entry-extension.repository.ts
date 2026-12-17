import { Observable } from 'rxjs';
import { Id, PagedResult } from '@core/models';
import {
  EntryExtension,
  ExtensionDecision,
  ExtensionListQuery,
  NewExtension,
} from '../models/entry-extension.model';

/** Ampliaciones de la fecha fin de una solicitud: pedirlas, listarlas y aprobarlas o rechazarlas. */
export abstract class EntryExtensionRepository {
  /** Ampliaciones de una solicitud (`entry-requests/{id}/extensions`; id = entry_request_id). */
  abstract forRequest(requestId: Id): Observable<readonly EntryExtension[]>;
  /** Todas las de la empresa, por estado. */
  abstract list(query: ExtensionListQuery): Observable<PagedResult<EntryExtension>>;
  abstract request(extension: NewExtension): Observable<void>;
  abstract decide(id: Id, decision: ExtensionDecision, comment: string): Observable<void>;
}
