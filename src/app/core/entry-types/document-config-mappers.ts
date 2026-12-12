import { Json, asList, isJson, text } from '@core/data/json-utils';
import { EntryRequirement } from './entry-type.model';

/** Cuerpo de POST /mantainer/document-config. */
export interface CreateDocumentConfigDto {
  readonly entry_type: string;
  readonly category: string;
  readonly type_document: string;
  readonly required: boolean;
}

/** Cuerpo de PATCH /mantainer/document-config/{id}/order (desde 1). */
export interface UpdateDocumentConfigOrderDto {
  readonly order_index: number;
}

/** Acepta true, 1, "true" o "1". */
function flag(value: unknown): boolean {
  return value === true || value === 1 || value === 'true' || value === '1';
}

/** `order_index` como número, o undefined si no viene o no es válido. */
function orderIndex(item: Json): number | undefined {
  const value = item['order_index'];
  const order = value === null || value === '' ? NaN : Number(value);
  return Number.isFinite(order) ? order : undefined;
}

function toEntryRequirement(item: Json): EntryRequirement | null {
  const name = text(item['type_document']);
  if (!name) return null;
  const id = text(item['document_config_id'] ?? item['entry_document_config_id'] ?? item['id']);
  const order = orderIndex(item);
  return {
    ...(id && { id }),
    ...(order !== undefined && { order }),
    name,
    category: text(item['category']) ?? '',
    required: flag(item['required'] ?? item['is_required']),
  };
}

/** Documentos de `mantainer/document-config` o `entry-trays/requirements`, ordenados por `order_index`. */
export function toEntryRequirements(body: unknown): readonly EntryRequirement[] {
  return asList(body)
    .filter(isJson)
    .map((item, index) => ({ item, rank: orderIndex(item) ?? Infinity, index }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ item }) => toEntryRequirement(item))
    .filter((r): r is EntryRequirement => r !== null);
}

/** Nombre comparable (sin mayúsculas ni espacios de más), para no repetir documentos. */
export function requirementNameKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
}

/** Cuerpo para crear un documento requerido de un tipo de ingreso. */
export function toCreateDocumentConfigDto(
  entryType: string,
  requirement: EntryRequirement,
): CreateDocumentConfigDto {
  return {
    entry_type: entryType,
    category: requirement.category,
    type_document: requirement.name,
    required: requirement.required,
  };
}
