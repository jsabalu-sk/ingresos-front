import { asJson, asList, isJson, text } from '@core/data/json-utils';
import { ApproverUserOption } from './approver-user.model';

/** Usuario aprobador para el selector (solo id, nombre y correo). */
export function toApproverUserOption(dto: unknown): ApproverUserOption {
  const data = asJson(dto);
  const pick = (...keys: string[]) => keys.map((key) => text(data[key])).find(Boolean);
  const email = pick('usuario_email', 'user_email', 'email') ?? '';
  return {
    id: pick('usuario_id', 'user_id', 'id') ?? '',
    nombre: pick('usuario_nombre', 'user_name', 'name', 'nombre') ?? email,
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
