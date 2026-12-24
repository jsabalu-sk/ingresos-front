import { ApproverUserOption, toApproverUserOption, toApproverUserOptions } from '@core/approvers';
import { asJson, findList, isJson, text } from '@core/data/json-utils';
import { Id, PagedResult } from '@core/models';
import { EntryAdminDetail, EntryApprover } from '../models/entry-admin.model';
import { EntryListQuery, EntryTray } from '../models';
import { toEntryRequestDetail, toEntryTray, toEntryTrayPage } from './entry-mappers';

// El contrato no documenta estas respuestas: se leen con los nombres de `entry-trays/list` e `info` (pendiente 59).

/** Cuerpo de POST /entry-dashboard/entry-request/change-responsible. */
export interface ChangeResponsibleDto {
  readonly entry_tray_id: string;
  readonly new_responsible_id: string;
}

/** Fila del administrador: igual a la de la bandeja, pero identificada por la solicitud. */
function toAdminEntry(dto: unknown): EntryTray {
  return { ...toEntryTray(dto), id: text(asJson(dto)['entry_request_id']) ?? '' };
}

/** Página de solicitudes; falla si la respuesta no trae una lista, para no mostrarla como vacía. */
export function toAdminEntryPage(body: unknown, query: EntryListQuery): PagedResult<EntryTray> {
  const trays = findList(body);
  if (!trays) throw new Error('La respuesta de entry-request no trae una lista.');
  const data = asJson(body);
  return toEntryTrayPage({ trays, pagination: data['pagination'] ?? data }, query, toAdminEntry);
}

/** Une `/{id}/info` y `/{id}/approvers-asigned`; los datos de la solicitud van en `entryRequest` o en la raíz. */
export function toEntryAdminDetail(
  requestId: Id,
  info: unknown,
  approvers: unknown,
): EntryAdminDetail {
  const data = asJson(info);
  const request = isJson(data['entryRequest']) ? data['entryRequest'] : data;
  const tray = { request_status: request['request_status'], ...asJson(data['tray']) };
  return {
    request: {
      ...toEntryRequestDetail({ ...data, entryRequest: request, tray }),
      requestId: String(requestId),
    },
    approvers: (findList(approvers) ?? []).map(toEntryApprover),
  };
}

// GET /{id}/approvers → [{ usuario_id, user_name, user_email, profile }], una fila por perfil: se filtra antes de quitar repetidos.
/** Usuarios que pueden aprobar la etapa de ese perfil. */
export function toApproverCandidates(body: unknown, perfil: string): readonly ApproverUserOption[] {
  return toApproverUserOptions(
    (findList(body) ?? []).filter((row) => text(asJson(row)['profile']) === perfil),
  );
}

function toEntryApprover(dto: unknown): EntryApprover {
  const data = asJson(dto);
  const user = toApproverUserOption(dto);
  return {
    id: text(data['entry_tray_id']) ?? '',
    perfil: text(data['tray_profile']) ?? '',
    usuarioId: user.id,
    // approvers-asigned trae el nombre en `asigned_name` y no trae id ni correo del usuario.
    nombre: text(data['asigned_name']) ?? user.nombre,
    email: user.email,
    estado: text(data['request_status']) ?? '',
    tipo: text(data['tray_type']) ?? '',
  };
}
