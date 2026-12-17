import { LocationAssignment } from '@core/locations';
import { Id } from '@core/models';
import { Person } from '@core/people';

/** Trabajador: persona propia de la empresa (`employees`). */
export interface Employee {
  readonly id: Id;
  readonly persona: Person;
  readonly sedes: readonly LocationAssignment[];
}

/** Bloqueo de un trabajador por un periodo (`employee-blocks`). */
export interface EmployeeBlock {
  readonly id: Id;
  /** Fechas tal como llegan (ISO o yyyy-MM-dd). */
  readonly inicio: string;
  readonly fin: string;
  readonly motivo: string;
  readonly resuelto: boolean;
}

/** Bloqueo de la lista general (`GET /employee-blocks`), con el trabajador al que pertenece. */
export interface ActiveEmployeeBlock extends EmployeeBlock {
  readonly employeeId: Id;
}

export interface NewEmployeeBlock {
  /** yyyy-MM-dd */
  readonly inicio: string;
  readonly fin: string;
  readonly motivo: string;
}

/** Resultado de la carga masiva: cuántos se crearon y el error de cada fila que falló. */
export interface BulkEmployeesResult {
  readonly creados: number;
  readonly errores: readonly BulkEmployeeError[];
}

export interface BulkEmployeeError {
  /** Fila del archivo (1 = primera persona) o null si el backend no la indica. */
  readonly fila: number | null;
  readonly documento: string;
  readonly mensaje: string;
}

export type EmployeeBlockStatus = 'active' | 'scheduled' | 'expired' | 'resolved';

/** Estado del bloqueo según `hoy` (yyyy-MM-dd); las fechas se comparan por día. */
export function blockStatus(block: EmployeeBlock, today: string): EmployeeBlockStatus {
  if (block.resuelto) return 'resolved';
  const day = (value: string) => value.slice(0, 10);
  if (block.fin && day(block.fin) < today) return 'expired';
  if (block.inicio && day(block.inicio) > today) return 'scheduled';
  return 'active';
}

/** Fecha de hoy en hora local, yyyy-MM-dd. */
export function localToday(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Estado que se muestra en la lista por trabajador: vigente gana a programado; sin bloqueo, sin entrada. */
export function blockStatusByEmployee(
  blocks: readonly ActiveEmployeeBlock[],
  today: string,
): ReadonlyMap<Id, 'active' | 'scheduled'> {
  const result = new Map<Id, 'active' | 'scheduled'>();
  for (const block of blocks) {
    if (!block.employeeId) continue;
    const status = blockStatus(block, today);
    if (status === 'active') result.set(block.employeeId, 'active');
    else if (status === 'scheduled' && !result.has(block.employeeId))
      result.set(block.employeeId, 'scheduled');
  }
  return result;
}

/** Un bloqueo se levanta mientras no haya terminado. */
export function canResolveBlock(status: EmployeeBlockStatus): boolean {
  return status === 'active' || status === 'scheduled';
}
