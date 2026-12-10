import { Observable } from 'rxjs';
import { Person } from '@core/people';
import { GateEntry, GateMark, GateSearchQuery, GateSearchResult } from '../models/gate.model';

export abstract class GateRepository {
  /** Busca a la persona por documento y sus solicitudes vigentes; 404 si no existe. */
  abstract search(query: GateSearchQuery): Observable<GateSearchResult>;
  /** Registra la marca de ingreso de la persona con esa solicitud. */
  abstract register(entry: GateEntry): Observable<void>;
  /** Personas con ingreso programado. */
  abstract planned(): Observable<readonly Person[]>;
  /** Marcas de ingreso registradas. */
  abstract marks(): Observable<readonly GateMark[]>;
}
