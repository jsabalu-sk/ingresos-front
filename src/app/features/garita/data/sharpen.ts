/** Radio del desenfoque que se resta: del orden de las barras de un código visto de cerca. */
const RADIUS = 4;
const AMOUNT = 3;

/** Pasa la imagen a grises y realza los bordes (en el mismo arreglo): recupera códigos algo desenfocados. */
export function sharpen({
  data,
  width,
  height,
}: Pick<ImageData, 'data' | 'width' | 'height'>): void {
  const size = width * height;
  const gray = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    gray[i] = 0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2];
  }
  const blurred = boxBlur(boxBlur(gray, height, width, width, 1), width, height, 1, width);
  for (let i = 0; i < size; i++) {
    // Uint8ClampedArray recorta solo a 0–255.
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = gray[i] + AMOUNT * (gray[i] - blurred[i]);
  }
}

/** Promedio móvil por líneas: `lines` líneas separadas `lineStep`, de `length` puntos separados `step`. */
function boxBlur(
  source: Float32Array,
  lines: number,
  length: number,
  lineStep: number,
  step: number,
): Float32Array {
  const result = new Float32Array(source.length);
  const last = length - 1;
  for (let line = 0; line < lines; line++) {
    const start = line * lineStep;
    const at = (i: number) => source[start + Math.min(last, Math.max(0, i)) * step];
    let sum = 0;
    for (let i = -RADIUS; i <= RADIUS; i++) sum += at(i);
    for (let i = 0; i < length; i++) {
      result[start + i * step] = sum / (2 * RADIUS + 1);
      sum += at(i + RADIUS + 1) - at(i - RADIUS);
    }
  }
  return result;
}
