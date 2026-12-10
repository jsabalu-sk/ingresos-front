import { Json, isJson, text } from '@core/data/json-utils';
import { CustomerDto, toCustomerDto, toPerson } from '@core/people';
import {
  INDUCTION_STATUS,
  INDUCTION_TYPES,
  Induction,
  InductionStatus,
  InductionType,
  NewInduction,
} from '../models/induction.model';

/** Cuerpo de POST /induction (CreateInductionDto del backend). */
export interface CreateInductionDto {
  readonly customer: CustomerDto;
  readonly type_induction: string;
}

const STATUS_ALIASES: Readonly<Record<string, InductionStatus>> = {
  pendiente: INDUCTION_STATUS.PENDIENTE,
  pending: INDUCTION_STATUS.PENDIENTE,
  en_progreso: INDUCTION_STATUS.EN_PROGRESO,
  'en progreso': INDUCTION_STATUS.EN_PROGRESO,
  in_progress: INDUCTION_STATUS.EN_PROGRESO,
  progress: INDUCTION_STATUS.EN_PROGRESO,
  aprobado: INDUCTION_STATUS.APROBADO,
  approved: INDUCTION_STATUS.APROBADO,
  desaprobado: INDUCTION_STATUS.DESAPROBADO,
  disapproved: INDUCTION_STATUS.DESAPROBADO,
  rejected: INDUCTION_STATUS.DESAPROBADO,
  failed: INDUCTION_STATUS.DESAPROBADO,
};

/** Convierte el tipo del backend al tipo del front; null si el backend no lo envía. */
function toType(value: unknown): InductionType | null {
  const raw = (text(value) ?? '').toLowerCase();
  if (!raw) return null;
  return raw.includes('mina') ? INDUCTION_TYPES.MINA : INDUCTION_TYPES.GENERAL;
}

/**
 * Estado del ciclo a partir de `cycle_status` (pending | in_progress | completed) e `induction_result`
 * (pending | approved | disapproved). Si está completado, el resultado decide aprobado/desaprobado.
 */
function toStatus(cycle: unknown, result: unknown): InductionStatus {
  const resultStatus = STATUS_ALIASES[(text(result) ?? '').toLowerCase()];
  const done =
    resultStatus === INDUCTION_STATUS.APROBADO || resultStatus === INDUCTION_STATUS.DESAPROBADO;
  const cycleRaw = (text(cycle) ?? '').toLowerCase();
  if (done && (cycleRaw === 'completed' || cycleRaw === 'completado' || !cycleRaw))
    return resultStatus;
  return STATUS_ALIASES[cycleRaw] ?? (done ? resultStatus : INDUCTION_STATUS.PENDIENTE);
}

/** Convierte una inducción de GET /induction al modelo del front. */
export function toInduction(dto: unknown, index: number): Induction {
  const data: Json = isJson(dto) ? dto : {};
  const customer: Json = [data['customer'], data['persona']].find(isJson) ?? data;
  const persona = toPerson(customer);
  return {
    id:
      text(data['id'] ?? data['induction_id'] ?? data['inductionId']) ??
      `${persona.numeroDocumento || 'sin-doc'}-${index}`,
    persona,
    // Respuesta real de GET /induction (plana): induction_id, type_document, document_number, first_name,
    // paternal_last_name, maternal_last_name, cycle_status, induction_result. No incluye el tipo de inducción.
    tipo: toType(data['type_induction'] ?? data['induction_type'] ?? data['tipo']),
    estado: toStatus(
      data['cycle_status'] ?? data['status'] ?? data['state'] ?? data['estado'],
      data['induction_result'] ?? data['result'] ?? data['resultado'],
    ),
  };
}

/** Convierte una nueva inducción al cuerpo que espera el backend. */
export function toCreateInductionDto(induction: NewInduction): CreateInductionDto {
  return {
    customer: toCustomerDto(induction.persona),
    type_induction: induction.tipo.toUpperCase(),
  };
}
