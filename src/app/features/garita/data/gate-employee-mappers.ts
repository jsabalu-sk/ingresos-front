import { Json, asJson, isJson, text } from '@core/data/json-utils';
import { toPerson } from '@core/people';
import { GateEmployeeResult, GateMark, GateMarkType, GateSearchQuery } from '../models/gate.model';
import { message, toGateMarkType, toGatePerson } from './gate-mappers';

// El contrato de employee-marks no documenta las respuestas: se leen varios nombres posibles.

/** Lee un sí/no del backend (`true`, `"true"`). */
function yes(value: unknown): boolean {
  return value === true || value === 'true';
}

/** POST /employee-marks/search: el trabajador (plano o en `employee`/`customer`) y si está autorizado. */
export function toGateEmployeeResult(raw: unknown, query: GateSearchQuery): GateEmployeeResult {
  const body = asJson(Array.isArray(raw) ? raw[0] : raw);
  const employee = asJson(body['employee'] ?? body['customer'] ?? body);
  const authorized = body['authorized'] ?? body['is_authorized'] ?? body['allowed'];
  return {
    persona: toGatePerson(employee, query),
    autorizado: yes(authorized),
    mensaje: message(body['messages'] ?? body['message'] ?? body['reason']),
  };
}

/** POST /employee-marks/register: tipo de la marca registrada, si la respuesta lo trae. */
export function toEmployeeMarkType(raw: unknown): GateMarkType | null {
  const body = asJson(raw);
  return toGateMarkType(body['type_mark'] ?? asJson(body['mark'])['type_mark']);
}

/** Una marca de trabajador: la persona va plana o en `employee`/`customer`. */
function toEmployeeMark(data: Json, person: Json): GateMark {
  return {
    id: text(data['id'] ?? data['employee_mark_id']) ?? '',
    persona: toPerson(person),
    numero: '',
    tipo: '',
    tipoMarca: toGateMarkType(data['type_mark']),
    mensaje: message(data['messages'] ?? data['message']),
    fecha: text(data['date_mark'] ?? data['created_at']) ?? null,
  };
}

/**
 * GET /employee-marks: una fila por marca, la más reciente primero. Acepta una marca por elemento o, como
 * `entry-mark/marks`, la persona con su lista `marks`.
 */
export function toEmployeeMarkList(raw: readonly Json[]): readonly GateMark[] {
  return raw
    .flatMap((item) => {
      const person = asJson(item['employee'] ?? item['customer'] ?? item);
      const marks = Array.isArray(item['marks']) ? item['marks'].filter(isJson) : [item];
      return marks.map((mark) => toEmployeeMark(mark, person));
    })
    .sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''));
}
