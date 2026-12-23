import { Json, asList, isJson, text } from '@core/data/json-utils';
import { Id } from '@core/models';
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

/** Cuerpo de PATCH /mantainer/document-config/{id}/required. */
export interface UpdateDocumentConfigRequiredDto {
  readonly required: boolean;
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

/** Documentos por crear: sin id y con un nombre que el backend aún no tiene. */
export function newRequirements(
  wanted: readonly EntryRequirement[],
  saved: readonly EntryRequirement[],
): readonly EntryRequirement[] {
  const names = new Set(saved.map((r) => requirementNameKey(r.name)));
  return wanted.filter((r) => r.id === undefined && !names.has(requirementNameKey(r.name)));
}

/** Documentos guardados cuyo Obligatorio cambió en el formulario, con el valor nuevo. */
export function changedRequired(
  wanted: readonly EntryRequirement[],
  saved: readonly EntryRequirement[],
): readonly { readonly id: Id; readonly required: boolean }[] {
  return saved.flatMap(({ id, required }) => {
    const target = id === undefined ? undefined : wanted.find((w) => w.id === id);
    return id !== undefined && target && target.required !== required
      ? [{ id, required: target.required }]
      : [];
  });
}

/** Documentos guardados cuya posición en el formulario (desde 1) no es su `order_index`, en orden. */
export function movedRequirements(
  wanted: readonly EntryRequirement[],
  saved: readonly EntryRequirement[],
): readonly { readonly id: Id; readonly order: number }[] {
  return saved
    .flatMap((r) => {
      if (r.id === undefined) return [];
      // Uno recién creado aún no tiene id en el formulario: se busca por nombre.
      const order =
        wanted.findIndex((w) =>
          w.id === undefined ? requirementNameKey(w.name) === requirementNameKey(r.name) : w.id === r.id,
        ) + 1;
      return order > 0 && order !== r.order ? [{ id: r.id, order }] : [];
    })
    .sort((a, b) => a.order - b.order);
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
