import { Observable } from 'rxjs';
import { EntryRequirement } from '../models/entry-request.model';

/** Requisitos documentales que pide cada tipo de ingreso de la empresa. */
export abstract class EntryRequirementRepository {
  abstract list(entryType: string): Observable<readonly EntryRequirement[]>;
}
