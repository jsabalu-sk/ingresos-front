/** Formato de un tipo de documento: el número se valida con `pattern`. */
export interface DocumentTypeRule {
  /** Valor que se envía al backend (`type_document`). */
  readonly value: string;
  readonly label: string;
  readonly pattern: RegExp;
  /** Formato en palabras, para la ayuda y el error. */
  readonly hint: string;
  readonly maxLength: number;
  /** Solo dígitos (teclado numérico en el móvil). */
  readonly numeric: boolean;
}

/** Tipos de documento de identidad de una persona (inducciones, personas de una solicitud). */
export const PERSON_DOCUMENT_TYPES: readonly DocumentTypeRule[] = [
  {
    value: 'DNI',
    label: 'DNI',
    pattern: /^\d{8}$/,
    hint: '8 dígitos',
    maxLength: 8,
    numeric: true,
  },
  {
    value: 'CE',
    label: 'Carnet de extranjería',
    pattern: /^[A-Za-z0-9]{1,12}$/,
    hint: 'hasta 12 letras o dígitos',
    maxLength: 12,
    numeric: false,
  },
  {
    value: 'Pasaporte',
    label: 'Pasaporte',
    pattern: /^[A-Za-z0-9]{9,12}$/,
    hint: '9 a 12 letras o dígitos',
    maxLength: 12,
    numeric: false,
  },
];

/** Tipos de documento de un usuario del sistema: los de persona más RUC (ya hay usuarios con RUC). */
export const USER_DOCUMENT_TYPES: readonly DocumentTypeRule[] = [
  ...PERSON_DOCUMENT_TYPES,
  {
    value: 'RUC',
    label: 'RUC',
    pattern: /^\d{11}$/,
    hint: '11 dígitos',
    maxLength: 11,
    numeric: true,
  },
];

/** Regla del tipo elegido, si existe. */
export function documentRule(
  rules: readonly DocumentTypeRule[],
  type: unknown,
): DocumentTypeRule | undefined {
  return rules.find((r) => r.value === type);
}
