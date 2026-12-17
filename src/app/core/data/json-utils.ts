export type Json = Record<string, unknown>;

/** Indica si el valor es un objeto JSON (no lista ni null). */
export function isJson(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Devuelve el valor como texto limpio, o undefined si está vacío o no es texto/número. */
export function text(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (typeof value === 'number') return String(value);
  return undefined;
}

/** Devuelve la lista de la respuesta (en la raíz o dentro de `data`/`items`). */
export function asList(body: unknown): readonly unknown[] {
  if (Array.isArray(body)) return body;
  if (isJson(body)) {
    const nested = body['data'] ?? body['items'];
    if (Array.isArray(nested)) return nested;
  }
  return [];
}

/** Devuelve el valor como objeto JSON, o un objeto vacío si no lo es. */
export function asJson(value: unknown): Json {
  return isJson(value) ? value : {};
}

/** Busca la lista de una respuesta sin documentar: raíz, `data`/`items` o la primera propiedad que sea lista. */
export function findList(body: unknown): readonly unknown[] | undefined {
  if (Array.isArray(body)) return body;
  if (!isJson(body)) return undefined;
  return [body['data'], body['items'], ...Object.values(body)].find(Array.isArray);
}
