import { asJson, isJson, text } from '@core/data/json-utils';
import { PagedResult } from '@core/models';
import { CustomerDto, toCustomerDto, toPerson } from '@core/people';
import {
  CreatedEntryRequest,
  EntryDocument,
  EntryHistoryEvent,
  EntryListQuery,
  EntryMotive,
  EntryOrder,
  EntryPerson,
  EntryProvider,
  EntryRequestDetail,
  EntryStage,
  EntryTray,
  NewEntryDocument,
  NewEntryPerson,
  NewEntryRequest,
  PersonRequirement,
  Responsible,
} from '../models';

/** Cuerpo de POST /entry-create (CreateEntryDto). */
export interface CreateEntryDto {
  readonly type_entry: string;
  readonly location_id: string;
  readonly initial_date: string;
  readonly final_date: string;
  readonly responsible_id: string;
  readonly required_induction: boolean;
  readonly provider?: {
    readonly provider_name: string;
    readonly document_type: string;
    readonly document_number: string;
  };
  readonly order?: {
    readonly order_number: string;
    readonly order_description: string;
    readonly order_type_currency: string;
    readonly order_amount: number;
    readonly order_contract_number: string;
  };
  readonly motive?: { readonly motive_description: string; readonly motive_detail: string };
}

// GET /entry-create/users-responsibles → { usuario_id, usuario_nombre, usuario_email }
export function toResponsible(dto: unknown): Responsible {
  const data = asJson(dto);
  return {
    id: text(data['usuario_id']) ?? '',
    nombre: text(data['usuario_nombre']) ?? '',
    email: text(data['usuario_email']) ?? '',
  };
}

// POST /entry-create → { entry_request_id, entry_number, type_entry, location_id, ... }
export function toCreatedEntryRequest(dto: unknown): CreatedEntryRequest {
  const data = asJson(dto);
  const trayId = text(data['entry_tray_id']);
  return {
    id: text(data['entry_request_id']) ?? '',
    numero: text(data['entry_number']) ?? '',
    ...(trayId && { trayId }),
  };
}

// GET /entry-trays/list → trays[]: { entry_tray_id, entry_number, location_name, type_entry, initial_date, final_date,
// request_status, provider_name, order_number, order_description, tray_type }. No trae responsable.
export function toEntryTray(dto: unknown): EntryTray {
  const data = asJson(dto);
  return {
    id: text(data['entry_tray_id']) ?? '',
    numero: text(data['entry_number']) ?? '',
    tipo: text(data['type_entry']) ?? '',
    sede: text(data['location_name']) ?? null,
    proveedor: text(data['provider_name']) ?? null,
    responsable: text(data['responsible_name'] ?? data['usuario_nombre']) ?? null,
    pedido: text(data['order_number']) ?? null,
    inicio: text(data['initial_date']) ?? null,
    fin: text(data['final_date']) ?? null,
    estado: text(data['request_status']) ?? '',
  };
}

/** Convierte { trays, pagination: { page, limit, total } } a PagedResult. */
export function toEntryTrayPage(
  body: unknown,
  query: EntryListQuery,
  toRow: (dto: unknown) => EntryTray = toEntryTray,
): PagedResult<EntryTray> {
  const data = asJson(body);
  const pagination = asJson(data['pagination']);
  const trays = Array.isArray(data['trays']) ? data['trays'] : [];
  return {
    items: trays.map(toRow),
    total: Number(pagination['total'] ?? trays.length),
    page: Number(pagination['page'] ?? query.page),
    pageSize: Number(pagination['limit'] ?? query.limit),
  };
}

/** Convierte la nueva solicitud al cuerpo del backend; las secciones ausentes no se envían. */
export function toCreateEntryDto(request: NewEntryRequest): CreateEntryDto {
  const { proveedor, pedido, motivo } = request;
  return {
    type_entry: request.tipo,
    location_id: request.sedeId,
    initial_date: request.inicio,
    final_date: request.fin,
    responsible_id: request.responsableId,
    required_induction: request.requiereInduccion,
    ...(proveedor && {
      provider: {
        provider_name: proveedor.nombre.trim(),
        document_type: proveedor.tipoDocumento,
        document_number: proveedor.numeroDocumento.trim(),
      },
    }),
    ...(pedido && {
      order: {
        order_number: pedido.numero.trim(),
        order_description: pedido.descripcion.trim(),
        order_type_currency: pedido.moneda,
        order_amount: pedido.monto,
        order_contract_number: pedido.contrato.trim(),
      },
    }),
    ...(motivo && {
      motive: {
        motive_description: motivo.descripcion.trim(),
        motive_detail: motivo.detalle.trim(),
      },
    }),
  };
}

/** Separa "Sociedad - Sede" (location_full_name); si no hay separador, todo es la sede. */
function splitLocation(full: string | undefined): { sociedad: string | null; sede: string | null } {
  if (!full) return { sociedad: null, sede: null };
  const index = full.indexOf(' - ');
  return index < 0
    ? { sociedad: null, sede: full }
    : { sociedad: full.slice(0, index).trim(), sede: full.slice(index + 3).trim() };
}

function toProvider(value: unknown): EntryProvider | null {
  if (!isJson(value)) return null;
  const nombre = text(value['provider_name']);
  const numeroDocumento = text(value['document_number']);
  if (!nombre && !numeroDocumento) return null;
  return {
    nombre: nombre ?? '',
    tipoDocumento: text(value['document_type']) ?? '',
    numeroDocumento: numeroDocumento ?? '',
  };
}

function toOrder(value: unknown): EntryOrder | null {
  if (!isJson(value)) return null;
  const numero = text(value['order_number']);
  if (!numero && !text(value['order_description'])) return null;
  const monto = Number(value['order_amount']);
  return {
    numero: numero ?? '',
    descripcion: text(value['order_description']) ?? '',
    moneda: text(value['order_type_currency']) ?? '',
    monto: Number.isFinite(monto) ? monto : 0,
    contrato: text(value['order_contract_number']) ?? '',
  };
}

// reason llega null en las pruebas; se aceptan los nombres de motive_* (creación) y reason_*.
function toMotive(value: unknown): EntryMotive | null {
  if (!isJson(value)) return null;
  const descripcion = text(
    value['motive_description'] ?? value['reason_description'] ?? value['description'],
  );
  const detalle = text(value['motive_detail'] ?? value['reason_detail'] ?? value['detail']);
  return descripcion || detalle ? { descripcion: descripcion ?? '', detalle: detalle ?? '' } : null;
}

// GET /entry-trays/info → { tray: { entry_tray_id, entry_request_id, request_status, tray_profile, tray_type },
// entryRequest: { type_entry, request_date, entry_number, initial_date, final_date, location_full_name }, provider, reason, order }
export function toEntryRequestDetail(body: unknown): EntryRequestDetail {
  const data = asJson(body);
  const tray = asJson(data['tray']);
  const request = asJson(data['entryRequest']);
  const ubicacion = text(request['location_full_name']);
  return {
    trayId: text(tray['entry_tray_id']) ?? '',
    requestId: text(tray['entry_request_id']) ?? '',
    numero: text(request['entry_number']) ?? '',
    tipo: text(request['type_entry']) ?? '',
    estado: text(tray['request_status']) ?? '',
    perfil: text(tray['tray_profile']) ?? '',
    trayType: text(tray['tray_type']) ?? '',
    ubicacion: ubicacion ?? null,
    ...splitLocation(ubicacion),
    responsable: text(request['responsible_name'] ?? request['usuario_nombre']) ?? null,
    inicio: text(request['initial_date']) ?? null,
    fin: text(request['final_date']) ?? null,
    solicitada: text(request['request_date'] ?? request['created_at']) ?? null,
    proveedor: toProvider(data['provider']),
    pedido: toOrder(data['order']),
    motivo: toMotive(data['reason'] ?? data['motive']),
  };
}

// GET /entry-documents/{entry_tray_id} → [{ entry_document_id, category, type_document, status_final, url_name, url_storage }]
export function toEntryDocument(dto: unknown): EntryDocument {
  const data = asJson(dto);
  return {
    id: text(data['entry_document_id']) ?? '',
    categoria: text(data['category']) ?? '',
    tipo: text(data['type_document']) ?? '',
    estado: text(data['status_final']) ?? '',
    archivo: text(data['url_name']) ?? null,
    storageKey: text(data['url_storage']) ?? null,
    enviado: data['is_send'] === true,
  };
}

/** Cuerpo de POST /entry-documents. */
export interface CreateEntryDocumentDto {
  readonly entry_tray_id: string;
  readonly category: string;
  readonly type_document: string;
  readonly document_id: string;
}

export function toCreateEntryDocumentDto(document: NewEntryDocument): CreateEntryDocumentDto {
  return {
    entry_tray_id: document.trayId,
    category: document.category,
    type_document: document.typeDocument,
    document_id: document.fileId,
  };
}

// GET /entry-customers/{entry_tray_id} → [{ entry_customer_id, customer_id, type_document, document_number, first_name,
// paternal_last_name, maternal_last_name, disabled_cus, evaluations: [{ entry_customer_evaluation_id, type_evaluation,
// type_response (FILE | NONE), response, is_send, status_final, comments }] }]
export function toEntryPerson(dto: unknown): EntryPerson {
  const data = asJson(dto);
  const evaluations = Array.isArray(data['evaluations']) ? data['evaluations'] : [];
  return {
    id: text(data['entry_customer_id']) ?? text(data['customer_id']) ?? '',
    persona: toPerson(data),
    requisitos: evaluations.map(toPersonRequirement),
    deshabilitada: data['disabled_cus'] === true,
  };
}

function toPersonRequirement(dto: unknown): PersonRequirement {
  const data = asJson(dto);
  return {
    id: text(data['entry_customer_evaluation_id']) ?? '',
    tipo: text(data['type_evaluation']) ?? '',
    respuesta: text(data['type_response']) ?? '',
    valor: text(data['response']) ?? '',
    enviado: data['is_send'] === true,
    archivo: null,
    estado: text(data['status_final']) ?? '',
    comentario: text(data['comments']) ?? null,
  };
}

/** Cuerpo de PUT /entry-customers/disable (`DisableCustomerDto`). */
export interface DisableCustomersDto {
  readonly entry_tray_id: string;
  readonly entry_customer_ids: readonly string[];
  readonly type_disable: 'ENABLE' | 'DISABLE';
}

/** Cuerpo de POST /entry-documents/evaluate. No admite comentario. */
export interface EvaluateDocumentDto {
  readonly entry_tray_id: string;
  readonly entry_document_id: string;
  readonly evaluation_result: string;
}

/** Cuerpo de POST /entry-trays/send (SendTraysDto). */
export interface SendTraysDto {
  readonly entry_tray_id: string;
}

/** Cuerpo de POST /entry-customers/response-evaluation (ResponseEvaluationDto). */
export interface ResponseEvaluationDto {
  readonly entry_customer_evaluation_id: string;
  /** Para FILE: la clave del archivo subido (`url_storage`). */
  readonly evaluation_response: string;
}

/** Cuerpo de POST /entry-customers/evaluate (EvaluateEntryCustomersDto). */
export interface EvaluateEntryCustomersDto {
  readonly entry_tray_id: string;
  readonly entry_customer_evaluation_id: string;
  readonly evaluation_result: string;
  readonly comment: string;
}

/** Cuerpo de POST /entry-customers (AddCustomerToEntryDto). */
export interface AddCustomerToEntryDto {
  readonly entry_tray_id: string;
  readonly customer: CustomerDto;
}

export function toAddCustomerToEntryDto(person: NewEntryPerson): AddCustomerToEntryDto {
  return { entry_tray_id: person.trayId, customer: toCustomerDto(person.persona) };
}

// GET /entry-trays/cicle → [{ tray_profile, request_status, usuario_nombre }]
export function toEntryStage(dto: unknown): EntryStage {
  const data = asJson(dto);
  return {
    nombre: text(data['tray_profile']) ?? '',
    estado: text(data['request_status']) ?? '',
    responsable: text(data['usuario_nombre']) ?? null,
  };
}

// Historial: aún no existe en el backend. Se aceptan los nombres más probables; ajustar cuando haya servicio.
export function toEntryHistoryEvent(dto: unknown): EntryHistoryEvent {
  const data = asJson(dto);
  return {
    accion: text(data['action'] ?? data['event'] ?? data['description']) ?? '',
    usuario: text(data['usuario_nombre'] ?? data['user_name']) ?? null,
    fecha: text(data['created_at'] ?? data['date']) ?? null,
    comentario: text(data['comment'] ?? data['comments'] ?? data['detail']) ?? null,
  };
}
