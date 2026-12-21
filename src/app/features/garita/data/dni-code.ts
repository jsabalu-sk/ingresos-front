/** Formatos del DNI: QR (DNI electrónico) y código de barras lineal con el número (DNI azul). */
export const DNI_CODE_FORMATS = ['QRCode', 'Code39'] as const;

/** Solo formas inequívocas: la lectura marca sola, así que un número dudoso se descarta. */
const DNI_PATTERNS: readonly RegExp[] = [
  // Número solo o con su dígito de verificación: 12345678, 12345678-9.
  /^(\d{8})(?:[-\s]?[0-9A-K])?$/i,
  // Número al inicio, separado del resto: 12345678|PEREZ|…
  /^(\d{8})[|;,@\t\r\n]/,
  // Líneas legibles por máquina del documento: I<PER12345678…
  /^I.PER(\d{8})(?!\d{2})/,
  // Número con su etiqueta: DNI: 12345678, ?dni=12345678.
  /\b(?:DNI|CUI)["'\s:=]{1,4}(\d{8})(?!\d)/i,
];

/** Número de DNI (8 dígitos) contenido en un código leído, o null si no se reconoce con seguridad. */
export function dniFromCode(code: string): string | null {
  const text = code.trim();
  for (const pattern of DNI_PATTERNS) {
    const match = pattern.exec(text);
    if (match) return match[1];
  }
  return null;
}
