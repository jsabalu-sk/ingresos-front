import { Observable } from 'rxjs';
import { LocationAssignmentSource } from '@core/locations';
import { Id, PagedResult } from '@core/models';
import { Person } from '@core/people';
import {
  ActiveEmployeeBlock,
  BulkEmployeesResult,
  Employee,
  EmployeeBlock,
  NewEmployeeBlock,
} from '../models/employee.model';

/** Trabajadores de la empresa activa: alta, sedes y bloqueos. */
export abstract class EmployeesRepository {
  abstract list(page: number, limit: number): Observable<PagedResult<Employee>>;
  abstract create(persona: Person): Observable<void>;
  /** Registra varios; las filas con error vuelven en el resultado sin cortar el resto. */
  abstract createMany(personas: readonly Person[]): Observable<BulkEmployeesResult>;

  /** Sedes del trabajador (`employees/{id}/locations`). */
  abstract readonly locations: LocationAssignmentSource;

  /** Bloqueos activos de todos los trabajadores (`GET /employee-blocks`). */
  abstract activeBlocks(): Observable<readonly ActiveEmployeeBlock[]>;
  abstract blocks(employeeId: Id): Observable<readonly EmployeeBlock[]>;
  abstract block(employeeId: Id, block: NewEmployeeBlock): Observable<void>;
  /** Da por terminado un bloqueo. */
  abstract resolveBlock(blockId: Id): Observable<void>;
}
