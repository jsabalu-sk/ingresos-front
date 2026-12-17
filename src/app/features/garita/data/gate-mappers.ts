import { Json, asJson, isJson, text } from '@core/data/json-utils';
import { SearchCustomerDto, toPerson, toSearchCustomerDto } from '@core/people';

/** Cuerpo de POST /entry-mark/search. */
export function toGateSearchDto(query: GateSearchQuery): SearchCustomerDto {
  return toSearchCustomerDto(query.tipoDocumento, query.numeroDocumento);
}
import {
  GateEntry,
  GateMark,
  GateMarkType,
  GatePerson,
  GateSearchQuery,
  GateSearchResult,
} from '../models/gate.model';

/** Cuerpo de POST /entry-mark/register (RegisterMarkDto). */
export interface RegisterMarkDto {
  readonly entry_number: string;
  readonly request_status: string;
  readonly type_entry: string;
  readonly authorized: boolean;
  readonly entry_customer_id: string;
  readonly messages: string;
}

export function toRegisterMarkDto(entry: GateEntry): RegisterMarkDto {
  return {
    entry_number: entry.numero,
    request_status: entry.estado,
    type_entry: entry.tipo,
    authorized: entry.autorizado,
    entry_customer_id: entry.personaSolicitudId,
    messages: entry.mensaje,
  };
}

/** Lee el mensaje del backend (texto o lista de textos). */
export function message(value: unknown): string {
  if (Array.isArray(value)) return value.map(text).filter(Boolean).join(' · ');
  return text(value) ?? '';
}

function toGateEntry(data: Json): GateEntry {
  const authorized = data['authorized'] ?? data['autorizado'];
  return {
    personaSolicitudId: text(data['entry_customer_id']) ?? '',
    numero: text(data['entry_number']) ?? '',
    tipo: text(data['type_entry']) ?? '',
    estado: text(data['request_status']) ?? '',
    autorizado: authorized === true || authorized === 'true',
    mensaje: message(data['messages'] ?? data['message']),
  };
}

/** Busca la lista de solicitudes en la respuesta; si no hay, toma la raíz como una sola solicitud. */
function entriesOf(body: Json, raw: unknown): readonly Json[] {
  if (Array.isArray(raw)) return raw.filter(isJson);
  for (const key of ['entries', 'entry_requests', 'requests', 'data']) {
    const list = body[key];
    if (Array.isArray(list)) return list.filter(isJson);
  }
  return body['entry_number'] || body['entry_customer_id'] ? [body] : [];
}

/**
 * POST /entry-mark/search → 201 `{ type_document, document_number, first_name, last_name, entries: [{ entry_number,
 * request_status, type_entry, authorized, entry_customer_id, messages }] }` (visto 2026-11-30); 404 si no existe.
 */
export function toGateSearchResult(raw: unknown, query: GateSearchQuery): GateSearchResult {
  const body = asJson(Array.isArray(raw) ? raw[0] : raw);
  return {
    persona: toGatePerson(asJson(body['customer'] ?? body), query),
    solicitudes: entriesOf(body, raw).map(toGateEntry),
  };
}

/** Persona encontrada; si el backend no envía el documento, se usa el buscado. */
export function toGatePerson(customer: Json, query: GateSearchQuery): GatePerson {
  const nombre = [
    text(customer['first_name']),
    text(customer['paternal_last_name']),
    text(customer['maternal_last_name']),
    text(customer['last_name']),
  ]
    .filter(Boolean)
    .join(' ');
  return {
    tipoDocumento: text(customer['type_document']) ?? query.tipoDocumento,
    numeroDocumento: text(customer['document_number']) ?? query.numeroDocumento.trim(),
    nombre: nombre || (text(customer['full_name'] ?? customer['name']) ?? ''),
  };
}

export function toGateMarkType(value: unknown): GateMarkType | null {
  const type = text(value)?.toUpperCase();
  return type === 'INGRESO' || type === 'SALIDA' ? type : null;
}

/** `authorized` de una marca (`true`/`false`, también como texto); `null` si no viene. */
export function toMarkAuthorized(value: unknown): boolean | null {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return null;
}

/**
 * Persona de GET /entry-mark/marks → una marca por cada elemento de su lista `marks` (visto 2026-12-04):
 * `{ type_document, document_number, first_name, …, marks: [{ id, entry_number, type_entry, type_mark, messages, date_mark }] }`.
 */
export function toGateMarks(data: Json): readonly GateMark[] {
  const persona = toPerson(data);
  const marks = Array.isArray(data['marks']) ? data['marks'].filter(isJson) : [];
  return marks.map((mark) => ({
    id: text(mark['id']) ?? '',
    persona,
    numero: text(mark['entry_number']) ?? '',
    tipo: text(mark['type_entry']) ?? '',
    tipoMarca: toGateMarkType(mark['type_mark']),
    autorizado: toMarkAuthorized(mark['authorized']),
    mensaje: message(mark['messages']),
    fecha: text(mark['date_mark']) ?? null,
  }));
}

/** Marcas de todas las personas, la más reciente primero. */
export function toGateMarkList(raw: readonly Json[]): readonly GateMark[] {
  return raw.flatMap(toGateMarks).sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? ''));
}
