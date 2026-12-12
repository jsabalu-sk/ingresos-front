import { asList, isJson, text } from '@core/data/json-utils';

/** Cuerpo de POST /mantainer/reason. */
export interface CreateReasonDto {
  readonly entry_type: string;
  readonly reason_description: string;
}

/** Texto comparable de un motivo (sin mayúsculas ni espacios de más). */
export function motiveKey(motive: string): string {
  return motive.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
}

/** Motivos de GET /mantainer/reason, en el orden recibido y sin repetir. */
export function toMotives(body: unknown): readonly string[] {
  const seen = new Set<string>();
  const motives: string[] = [];
  for (const item of asList(body)) {
    const motive = isJson(item)
      ? text(item['reason_description'] ?? item['description'] ?? item['motive_description'])
      : text(item);
    if (motive && !seen.has(motiveKey(motive))) {
      seen.add(motiveKey(motive));
      motives.push(motive);
    }
  }
  return motives;
}

/** Motivos del formulario que el backend aún no tiene. */
export function newMotives(wanted: readonly string[], saved: readonly string[]): readonly string[] {
  const keys = new Set(saved.map(motiveKey));
  return wanted.filter((m) => !keys.has(motiveKey(m)));
}
