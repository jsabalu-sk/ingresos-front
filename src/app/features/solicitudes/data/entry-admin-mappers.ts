import { asJson, asList, text } from '@core/data/json-utils';
import { EntryAdminDetail, EntryApprover } from '../models/entry-admin.model';
import { EntryTray } from '../models/entry-request.model';
import { toEntryRequestDetail, toEntryTray } from './entry-mappers';

/** Cuerpo provisional de PUT /entry-admin/approver. */
export interface ChangeApproverDto {
  readonly entry_tray_id: string;
  readonly usuario_id: string;
}

/** Fila del administrador: igual a la de la bandeja, pero identificada por la solicitud. */
export function toAdminEntry(dto: unknown): EntryTray {
  return { ...toEntryTray(dto), id: text(asJson(dto)['entry_request_id']) ?? '' };
}

// Provisional: lo de `entry-trays/info` + approvers: [{ entry_tray_id, tray_profile, usuario_id, usuario_nombre,
// usuario_email, request_status }].
export function toEntryAdminDetail(body: unknown): EntryAdminDetail {
  return {
    request: toEntryRequestDetail(body),
    approvers: asList(asJson(body)['approvers']).map(toEntryApprover),
  };
}

function toEntryApprover(dto: unknown): EntryApprover {
  const data = asJson(dto);
  return {
    id: text(data['entry_tray_id']) ?? '',
    perfil: text(data['tray_profile']) ?? '',
    usuarioId: text(data['usuario_id']) ?? '',
    nombre: text(data['usuario_nombre']) ?? '',
    email: text(data['usuario_email']) ?? '',
    estado: text(data['request_status']) ?? '',
  };
}
