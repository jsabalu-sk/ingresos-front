import { Observable } from 'rxjs';
import { Person } from '@core/people';
import {
  GateEmployeeResult,
  GateEntry,
  GateMark,
  GateMarkType,
  GateSearchQuery,
  GateSearchResult,
} from '../models/gate.model';

export abstract class GateRepository {
  /** Busca a la persona por documento y sus solicitudes vigentes; 404 si no existe. */
  abstract search(query: GateSearchQuery): Observable<GateSearchResult>;
  /** Registra la marca de ingreso de la persona con esa solicitud. */
  abstract register(entry: GateEntry): Observable<void>;
  /** Personas con ingreso programado. */
  abstract planned(): Observable<readonly Person[]>;
  /** Marcas de ingreso registradas. */
  abstract marks(): Observable<readonly GateMark[]>;

  /** Busca al trabajador por documento y si está autorizado; 404 si no existe. */
  abstract searchEmployee(query: GateSearchQuery): Observable<GateEmployeeResult>;
  /** El backend valida y registra la marca; devuelve el tipo (ingreso o salida) si lo informa. */
  abstract registerEmployee(query: GateSearchQuery): Observable<GateMarkType | null>;
  /** Marcas de trabajadores de hoy. */
  abstract employeeMarks(): Observable<readonly GateMark[]>;
}
