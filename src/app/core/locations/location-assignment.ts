import { Observable, map } from 'rxjs';
import { ApiService } from '@core/api/api.service';
import { asJson, findList, text } from '@core/data/json-utils';
import { Id } from '@core/models';

/** Sede asignada a alguien (trabajador o usuario); `id` es el de la asignación, para quitarla. */
export interface LocationAssignment {
  readonly id: Id;
  readonly locationId: Id;
  readonly nombre: string;
}

/** Sedes asignadas a un dueño (trabajador o usuario): listar, asignar y quitar. */
export interface LocationAssignmentSource {
  list(ownerId: Id): Observable<readonly LocationAssignment[]>;
  assign(ownerId: Id, locationId: Id): Observable<void>;
  remove(ownerId: Id, assignmentId: Id): Observable<void>;
}

// Respuesta real: employees `{ location_employee_id, location_id, location_name }`; users `{ usuario_location_id, location_id }`.
export function toLocationAssignment(dto: unknown): LocationAssignment {
  const data = asJson(dto);
  const location = asJson(data['location']);
  const pick = (source: Record<string, unknown>, ...keys: string[]) =>
    keys.map((k) => text(source[k])).find(Boolean);
  return {
    id:
      pick(
        data,
        'location_employee_id',
        'usuario_location_id',
        'location_user_id',
        'assignment_id',
        'employee_location_id',
        'user_location_id',
        'id',
      ) ?? '',
    locationId: pick(data, 'location_id') ?? pick(location, 'location_id', 'id') ?? '',
    nombre:
      pick(data, 'location_name', 'location_full_name', 'name') ??
      pick(location, 'location_name', 'name') ??
      '',
  };
}

/** `{resource}/{id}/locations` (GET, POST `{ location_id }`) y `…/{assignmentId}` (DELETE): employees y users. */
export function apiLocationAssignments(
  api: ApiService,
  resource: string,
): LocationAssignmentSource {
  const path = (ownerId: Id) => `${resource}/${encodeURIComponent(ownerId)}/locations`;
  return {
    list: (ownerId) =>
      api
        .get<unknown>(path(ownerId))
        .pipe(map((body) => (findList(body) ?? []).map(toLocationAssignment))),
    assign: (ownerId, locationId) =>
      api
        .post<unknown, { location_id: string }>(path(ownerId), { location_id: String(locationId) })
        .pipe(map(() => undefined)),
    remove: (ownerId, assignmentId) =>
      api
        .delete<unknown>(`${path(ownerId)}/${encodeURIComponent(assignmentId)}`)
        .pipe(map(() => undefined)),
  };
}
