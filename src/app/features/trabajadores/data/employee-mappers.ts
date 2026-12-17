import { Json, asJson, findList, isJson, text } from '@core/data/json-utils';
import { toLocationAssignment } from '@core/locations';
import { PagedResult } from '@core/models';
import { Person, toPerson } from '@core/people';
import {
  ActiveEmployeeBlock,
  BulkEmployeeError,
  BulkEmployeesResult,
  Employee,
  EmployeeBlock,
  NewEmployeeBlock,
} from '../models/employee.model';

// El contrato de employees y employee-blocks no documenta las respuestas: se leen varios nombres posibles.

/** Cuerpo de POST /employees (CreateEmployeeDto); el apellido materno es opcional. */
export interface CreateEmployeeDto {
  readonly type_document: string;
  readonly document_number: string;
  readonly first_name: string;
  readonly paternal_last_name: string;
  readonly maternal_last_name?: string;
}

export interface CreateEmployeeBlockDto {
  readonly employee_id: number;
  readonly start_date: string;
  readonly end_date: string;
  readonly reason: string;
}

const pick = (data: Json, ...keys: string[]) => keys.map((k) => text(data[k])).find(Boolean);

export function toCreateEmployeeDto(persona: Person): CreateEmployeeDto {
  const materno = persona.apellidoMaterno.trim();
  return {
    type_document: persona.tipoDocumento,
    document_number: persona.numeroDocumento.trim(),
    first_name: persona.nombre.trim(),
    paternal_last_name: persona.apellidoPaterno.trim(),
    ...(materno && { maternal_last_name: materno }),
  };
}

export function toEmployee(dto: unknown): Employee {
  const data = asJson(dto);
  const person = isJson(data['customer']) ? data['customer'] : data;
  const sedes = findList(data['locations'] ?? data['employee_locations']) ?? [];
  return {
    id: pick(data, 'employee_id', 'id') ?? '',
    persona: toPerson(person),
    sedes: sedes.map(toLocationAssignment),
  };
}

/** Página de trabajadores: lista en la raíz o anidada; paginación en `pagination`, `meta` o la raíz. */
export function toEmployeePage(
  body: unknown,
  query: { page: number; limit: number },
): PagedResult<Employee> {
  const list = findList(body);
  if (!list) throw new Error('La respuesta de employees no trae una lista.');
  const data = asJson(body);
  const pagination = asJson(data['pagination'] ?? data['meta']);
  const num = (key: string) => Number(pagination[key] ?? data[key]) || undefined;
  return {
    items: list.map(toEmployee),
    total: num('total') ?? list.length,
    page: num('page') ?? query.page,
    pageSize: num('limit') ?? query.limit,
  };
}

export function toEmployeeBlock(dto: unknown): EmployeeBlock {
  const data = asJson(dto);
  const status = (pick(data, 'status', 'block_status') ?? '').toUpperCase();
  return {
    id: pick(data, 'employee_block_id', 'block_id', 'id') ?? '',
    inicio: pick(data, 'start_date') ?? '',
    fin: pick(data, 'end_date') ?? '',
    motivo: pick(data, 'reason') ?? '',
    resuelto:
      data['resolved'] === true ||
      data['is_resolved'] === true ||
      !!text(data['resolved_at']) ||
      status === 'RESOLVED',
  };
}

/** Item de GET /employee-blocks: el trabajador viene plano (`employee_id`) o anidado en `employee`. */
export function toActiveEmployeeBlock(dto: unknown): ActiveEmployeeBlock {
  const data = asJson(dto);
  const employee = isJson(data['employee']) ? data['employee'] : {};
  return {
    ...toEmployeeBlock(dto),
    employeeId: pick(data, 'employee_id') ?? pick(employee, 'employee_id', 'id') ?? '',
  };
}

export function toCreateEmployeeBlockDto(
  employeeId: string,
  block: NewEmployeeBlock,
): CreateEmployeeBlockDto {
  return {
    employee_id: Number(employeeId),
    // El backend exige yyyy-MM-dd, sin hora (regex en CreateEmployeeBlockDto).
    start_date: block.inicio.slice(0, 10),
    end_date: block.fin.slice(0, 10),
    reason: block.motivo.trim(),
  };
}

/** Respuesta de POST /employees/bulk: creados y errores por fila (`errors`, `failed` o `results` con error). */
export function toBulkEmployeesResult(body: unknown, sent: number): BulkEmployeesResult {
  const data = asJson(body);
  const results = findList(data['results']) ?? [];
  const failed =
    findList(data['errors'] ?? data['failed']) ??
    results.filter((r) => !!text(asJson(r)['error']) || asJson(r)['success'] === false);
  const errores = failed.map(toBulkEmployeeError);
  const created = Number(data['created'] ?? data['created_count'] ?? data['success_count']);
  return {
    creados: Number.isFinite(created) ? created : Math.max(sent - errores.length, 0),
    errores,
  };
}

function toBulkEmployeeError(dto: unknown): BulkEmployeeError {
  const data = asJson(dto);
  const employee = asJson(data['employee'] ?? data['item']);
  const index = Number(data['index'] ?? data['row']);
  return {
    // `index` del backend empieza en 0; la fila que ve el usuario, en 1.
    fila: Number.isInteger(index) ? index + 1 : null,
    documento: pick(data, 'document_number') ?? pick(employee, 'document_number') ?? '',
    mensaje: pick(data, 'error', 'message', 'reason') ?? 'No se pudo registrar.',
  };
}
