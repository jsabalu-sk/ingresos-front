/** Formatos de los que se acepta un DNI. Sin ITF ni EAN: pueden leerse a medias o ser de un producto. */
const TRUSTED_FORMATS = ['qrcode', 'pdf417', 'code39', 'code128', 'codabar', 'datamatrix', 'aztec'];

/** Acepta los nombres de zxing (`Code39Std`) y del navegador (`code_39`). */
export function isTrustedFormat(format: string): boolean {
  const name = format.replace(/[^a-z0-9]/gi, '').toLowerCase();
  return TRUSTED_FORMATS.some((trusted) => name.startsWith(trusted));
}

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

/** Forma de un código sin datos personales (dígitos → 0, letras → A/a), para saber qué formato trae. */
export function maskCode(code: string): string {
  return code
    .slice(0, 120)
    .replace(/(DNI|dni|CUI|cui|https?)|(\d)|(\p{Lu})|\p{L}/gu, (_, word, digit, upper) =>
      word ? word : digit ? '0' : upper ? 'A' : 'a',
    );
}
