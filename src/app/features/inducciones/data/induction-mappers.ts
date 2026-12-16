import { toIsoDate } from '@core/data/date-utils';
import { Json, asJson, isJson, text } from '@core/data/json-utils';
import { Id } from '@core/models';
import { CustomerDto, toCustomerDto, toPerson } from '@core/people';
import {
  INDUCTION_STATUS,
  INDUCTION_TYPES,
  Induction,
  InductionEvaluation,
  InductionEvidence,
  InductionResult,
  InductionStatus,
  InductionType,
  NewInduction,
} from '../models/induction.model';

/** Cuerpo de POST /induction (CreateInductionDto del backend). */
export interface CreateInductionDto {
  readonly customer: CustomerDto;
  readonly type_induction: string;
}

/** Cuerpo de POST /induction/add-evidence. */
export interface AddEvidenceDto {
  readonly induction_id: string;
  readonly file_id: string;
}

/** Cuerpo de POST /induction/add-to-evaluation. */
export interface AddToEvaluationDto {
  readonly induction_id: string;
  readonly start_date: string;
  readonly end_date: string;
  readonly induction_result: string;
  readonly hours_induction: number;
  readonly comment?: string;
}

/** Valores de `induction_result`, iguales a los que devuelve GET /induction. */
const RESULT_DTO: Readonly<Record<InductionResult, string>> = {
  aprobado: 'approved',
  desaprobado: 'disapproved',
};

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

/** Evidencia del detalle: objeto, lista (la última) o campos del archivo en la raíz. */
function toEvidence(data: Json): InductionEvidence | undefined {
  const raw = data['evidence'] ?? data['evidences'] ?? data['file'] ?? data['files'];
  const last: unknown = Array.isArray(raw) ? raw.at(-1) : raw;
  const item = isJson(last) ? last : data;
  const file = isJson(item['file']) ? item['file'] : item;
  const storageKey = text(file['url_storage']) ?? null;
  if (!isJson(last) && !text(last) && !storageKey) return undefined;
  return { nombre: text(file['url_name']) ?? 'Evidencia', storageKey };
}

/** Evaluación guardada, o undefined sin resultado; las fechas se envían como start_date/end_date y vuelven como *_validity. */
function toEvaluation(data: Json): InductionEvaluation | undefined {
  const resultado = STATUS_ALIASES[(text(data['induction_result']) ?? '').toLowerCase()];
  if (resultado !== INDUCTION_STATUS.APROBADO && resultado !== INDUCTION_STATUS.DESAPROBADO)
    return undefined;
  return {
    inicio: (text(data['start_validity']) ?? '').slice(0, 10),
    fin: (text(data['end_validity']) ?? '').slice(0, 10),
    horas: Number(data['hours_induction']) || 0,
    resultado,
    comentario: text(data['comment']),
  };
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

/** Convierte GET /induction/{id} (en la raíz o dentro de `data`), con su evidencia y evaluación. */
export function toInductionDetail(body: unknown, id: Id): Induction {
  const root = asJson(body);
  const data = isJson(root['data']) ? root['data'] : root;
  return {
    ...toInduction(data, 0),
    id,
    evidencia: toEvidence(data),
    evaluacion: toEvaluation(data),
  };
}

/** Arma el cuerpo de POST /induction/add-to-evaluation. */
export function toAddToEvaluationDto(id: Id, evaluation: InductionEvaluation): AddToEvaluationDto {
  const comment = evaluation.comentario?.trim();
  return {
    induction_id: id,
    start_date: toIsoDate(evaluation.inicio),
    end_date: toIsoDate(evaluation.fin),
    induction_result: RESULT_DTO[evaluation.resultado],
    hours_induction: evaluation.horas,
    ...(comment ? { comment } : {}),
  };
}
