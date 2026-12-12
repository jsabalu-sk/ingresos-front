import { Observable } from 'rxjs';
import { Id } from '@core/models';
import { EntryRequirement } from '../models/entry-request.model';

/** Solicitud de la que se piden los requisitos (su bandeja). */
export interface EntryRequirementQuery {
  readonly trayId: Id;
}

/** Requisitos documentales que pide una solicitud. */
export abstract class EntryRequirementRepository {
  abstract list(query: EntryRequirementQuery): Observable<readonly EntryRequirement[]>;
}
