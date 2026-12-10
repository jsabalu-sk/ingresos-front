import { Json, text } from '@core/data/json-utils';
import { Person } from './person.model';

/** `customer` que reciben POST /induction y POST /entry-customers (CustomerDto). */
export interface CustomerDto {
  readonly type_document: string;
  readonly document_number: string;
  readonly first_name: string;
  readonly paternal_last_name: string;
  readonly maternal_last_name: string;
}

/** Lee la persona desde un objeto del backend (acepta también los nombres en español). */
export function toPerson(data: Json): Person {
  return {
    tipoDocumento: text(data['type_document'] ?? data['tipo_documento']) ?? '',
    numeroDocumento: text(data['document_number'] ?? data['numero_documento']) ?? '',
    nombre: text(data['first_name'] ?? data['nombre']) ?? '',
    apellidoPaterno: text(data['paternal_last_name'] ?? data['apellido_paterno']) ?? '',
    apellidoMaterno: text(data['maternal_last_name'] ?? data['apellido_materno']) ?? '',
  };
}

/** Convierte la persona al `customer` que espera el backend, sin espacios sobrantes. */
export function toCustomerDto(persona: Person): CustomerDto {
  return {
    type_document: persona.tipoDocumento,
    document_number: persona.numeroDocumento.trim(),
    first_name: persona.nombre.trim(),
    paternal_last_name: persona.apellidoPaterno.trim(),
    maternal_last_name: persona.apellidoMaterno.trim(),
  };
}

/** Búsqueda de una persona por documento exacto: POST /entry-customers/search y /entry-mark/search (SearchCustomerDto). */
export interface SearchCustomerDto {
  readonly type_document: string;
  readonly document_number: string;
}

export function toSearchCustomerDto(
  tipoDocumento: string,
  numeroDocumento: string,
): SearchCustomerDto {
  return { type_document: tipoDocumento, document_number: numeroDocumento.trim() };
}
