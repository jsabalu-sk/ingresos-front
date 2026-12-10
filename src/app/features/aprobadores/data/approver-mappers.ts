import { Json, asJson, asList, isJson, text } from '@core/data/json-utils';
import { PagedResult } from '@core/models';
import {
  ApproverAssignment,
  ApproverQuery,
  ApproverUserOption,
  NewApproverAssignment,
} from '../models/approver.model';

/** Cuerpo de POST /mantainer/association-location. */
export interface CreateAssociationLocationDto {
  readonly location_id: string;
  readonly usuario_id: string;
  readonly profile: string;
}

export function toCreateAssociationLocationDto(
  assignment: NewApproverAssignment,
): CreateAssociationLocationDto {
  return {
    location_id: String(assignment.locationId),
    usuario_id: String(assignment.usuarioId),
    profile: assignment.profile,
  };
}

/** Primer texto no vacío entre las claves dadas. */
function pick(data: Json, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const value = text(data[key]);
    if (value) return value;
  }
  return undefined;
}

// Fila de GET /mantainer/association-location (visto 2026-12-04): { association_id, organization_name, location_name,
// usuario_id, user_name, user_email, profile, created_at }.
export function toApproverAssignment(dto: unknown): ApproverAssignment {
  const data = asJson(dto);
  return {
    id: pick(data, ['association_id']) ?? null,
    usuarioId: pick(data, ['usuario_id']) ?? '',
    usuarioNombre: pick(data, ['user_name']) ?? null,
    usuarioEmail: pick(data, ['user_email']) ?? null,
    locationId: pick(data, ['location_id']) ?? '',
    locationNombre: pick(data, ['location_name']) ?? null,
    organizacionNombre: pick(data, ['organization_name']) ?? null,
    profile: pick(data, ['profile']) ?? '',
  };
}

/** Respuesta: `{ associationLocations: [...], pagination: { page, limit, total, totalPages } }`. */
export function toApproverPage(
  body: unknown,
  query: ApproverQuery,
): PagedResult<ApproverAssignment> {
  const root = asJson(body);
  const list = root['associationLocations'];
  const items = (Array.isArray(list) ? list : []).map(toApproverAssignment);
  const total = Number(asJson(root['pagination'])['total']);
  return {
    items,
    total: Number.isFinite(total) && total >= items.length ? total : items.length,
    page: query.page,
    pageSize: query.pageSize,
  };
}

/** Usuario aprobador para el selector (solo id, nombre y correo). */
export function toApproverUserOption(dto: unknown): ApproverUserOption {
  const data = asJson(dto);
  const email = pick(data, ['usuario_email', 'user_email', 'email']) ?? '';
  return {
    id: pick(data, ['usuario_id', 'user_id', 'id']) ?? '',
    nombre: pick(data, ['usuario_nombre', 'user_name', 'name', 'nombre']) ?? email,
    email,
  };
}

// GET /mantainer/list-approvers: el swagger no documenta la respuesta. Se acepta la lista en la raíz, en `data`/`items`
// o en la primera propiedad que sea lista (p. ej. `approvers`); se descartan los usuarios sin id y los repetidos.
export function toApproverUserOptions(body: unknown): readonly ApproverUserOption[] {
  const direct = asList(body);
  const list =
    direct.length || !isJson(body) ? direct : (Object.values(body).find(Array.isArray) ?? []);
  const seen = new Set<string>();
  return list.map(toApproverUserOption).filter((u) => {
    const id = String(u.id);
    if (!id || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}
