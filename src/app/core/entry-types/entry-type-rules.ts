import { isTrayProfile } from '@core/config/profiles';
import { isJson } from '@core/data/json-utils';
import { EntryTypeConfig } from './entry-type.model';

/** Clave `type_document` a partir del nombre: "Seguro Vida Ley" → "SEGURO_VIDA_LEY". */
export function requirementKey(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/** Valida lo guardado: un valor dañado o de otra versión se descarta. */
function isEntryTypeConfig(value: unknown): value is EntryTypeConfig {
  return (
    isJson(value) &&
    typeof value['value'] === 'string' &&
    typeof value['label'] === 'string' &&
    isJson(value['sections']) &&
    isTrayProfile(value['completedBy']) &&
    Array.isArray(value['requirements'])
  );
}

/**
 * Tipos de la empresa: siempre los de `defaults` (los que acepta el backend), en su orden, con lo editado encima.
 * Lo guardado de un tipo que ya no existe se ignora.
 */
export function mergeEntryTypes(
  defaults: readonly EntryTypeConfig[],
  saved: readonly unknown[] | null,
): readonly EntryTypeConfig[] {
  const edited = (saved ?? []).filter(isEntryTypeConfig);
  return defaults.map((base) => edited.find((t) => t.value === base.value) ?? base);
}
