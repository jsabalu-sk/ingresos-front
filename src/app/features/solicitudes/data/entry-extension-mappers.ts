import { Json, asJson, findList, isJson, text } from '@core/data/json-utils';
import { PagedResult } from '@core/models';
import {
  EntryExtension,
  ExtensionDecision,
  ExtensionFile,
  NewExtension,
} from '../models/entry-extension.model';

// El contrato de entry-extensions no documenta las respuestas: se leen varios nombres posibles.

/** Cuerpo de POST /entry-extensions (CreateExtensionDto). */
export interface CreateExtensionDto {
  readonly entry_request_id: string;
  readonly requested_final_date: string;
  readonly reason: string;
  readonly file_ids?: readonly string[];
}

/** Cuerpo de POST /entry-extensions/{id}/decision (ReviewExtensionDto); el comentario es obligatorio. */
export interface ReviewExtensionDto {
  readonly decision: ExtensionDecision;
  readonly comment: string;
}

const pick = (data: Json, ...keys: string[]) => keys.map((k) => text(data[k])).find(Boolean);
/** Nombre de una persona plana (`x_name`) o anidada (`{ name | full_name | first_name… }`). */
const personName = (data: Json, ...keys: string[]): string => {
  for (const key of keys) {
    const value = data[key];
    if (isJson(value)) {
      const full =
        pick(value, 'full_name', 'name', 'nombre') ??
        [pick(value, 'first_name'), pick(value, 'paternal_last_name', 'last_name')]
          .filter(Boolean)
          .join(' ');
      if (full) return full;
    } else if (text(value)) return text(value) ?? '';
  }
  return '';
};

export function toCreateExtensionDto(extension: NewExtension): CreateExtensionDto {
  const fileIds = extension.fileIds.map(String).filter(Boolean);
  return {
    entry_request_id: String(extension.requestId),
    // El contrato espera fecha y hora (ej. 2026-12-31T23:59:59): vale hasta el final del día.
    requested_final_date: `${extension.fin.slice(0, 10)}T23:59:59`,
    reason: extension.motivo.trim(),
    ...(fileIds.length ? { file_ids: fileIds } : {}),
  };
}

export function toReviewExtensionDto(
  decision: ExtensionDecision,
  comment: string,
): ReviewExtensionDto {
  return { decision, comment: comment.trim() };
}

function toExtensionFile(dto: unknown): ExtensionFile {
  const data = asJson(dto);
  const file = isJson(data['file']) ? data['file'] : data;
  return {
    id: pick(file, 'file_id', 'id') ?? pick(data, 'file_id') ?? '',
    nombre: pick(file, 'original_name', 'file_name', 'name') ?? 'Documento',
    storageKey: pick(file, 'url_storage', 'storage_key', 'url') ?? '',
  };
}

export function toEntryExtension(dto: unknown): EntryExtension {
  const data = asJson(dto);
  const request = asJson(data['entry_request'] ?? data['request']);
  const files = findList(data['files'] ?? data['documents'] ?? data['attachments']) ?? [];
  return {
    id: pick(data, 'entry_extension_id', 'extension_id', 'id') ?? '',
    requestId: pick(data, 'entry_request_id') ?? pick(request, 'entry_request_id', 'id') ?? '',
    numero:
      pick(data, 'request_number', 'entry_number', 'correlative', 'number') ??
      pick(request, 'request_number', 'correlative', 'number', 'code') ??
      '',
    finActual:
      pick(data, 'current_final_date', 'previous_final_date', 'original_final_date') ??
      pick(request, 'final_date', 'end_date') ??
      null,
    finSolicitada: pick(data, 'requested_final_date', 'new_final_date') ?? null,
    motivo: pick(data, 'reason') ?? '',
    estado: (pick(data, 'status', 'extension_status') ?? '').toUpperCase(),
    solicitante: personName(data, 'requested_by_name', 'requester_name', 'requested_by', 'user'),
    solicitadaEl: pick(data, 'created_at', 'requested_at') ?? null,
    revisor: personName(data, 'reviewed_by_name', 'reviewer_name', 'reviewed_by', 'reviewer'),
    comentario: pick(data, 'comment', 'review_comment', 'decision_comment') ?? '',
    revisadaEl: pick(data, 'reviewed_at', 'decided_at') ?? null,
    archivos: files.map(toExtensionFile).filter((f) => f.id || f.storageKey),
  };
}

export function toEntryExtensions(body: unknown): readonly EntryExtension[] {
  return (findList(body) ?? []).map(toEntryExtension);
}

export function toExtensionPage(
  body: unknown,
  query: { page: number; limit: number },
): PagedResult<EntryExtension> {
  const list = findList(body);
  if (!list) throw new Error('La respuesta de entry-extensions no trae una lista.');
  const data = asJson(body);
  const pagination = asJson(data['pagination'] ?? data['meta']);
  const num = (key: string) => Number(pagination[key] ?? data[key]) || undefined;
  return {
    items: list.map(toEntryExtension),
    total: num('total') ?? list.length,
    page: num('page') ?? query.page,
    pageSize: num('limit') ?? query.limit,
  };
}
