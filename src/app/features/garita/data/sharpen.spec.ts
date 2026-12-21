import { describe, expect, it } from 'vitest';
import { sharpen } from './sharpen';

/** Imagen de 40×3 con el mismo gris por columna. */
function image(column: (x: number) => number) {
  const width = 40;
  const height = 3;
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let i = 0; i < width * height; i++) data.fill(column(i % width), i * 4, i * 4 + 3);
  return { data, width, height };
}

describe('sharpen', () => {
  it('no cambia una zona lisa', () => {
    const flat = image(() => 120);
    sharpen(flat);
    expect([flat.data[0], flat.data[4 * 60], flat.data[3]]).toEqual([120, 120, 255]);
  });

  it('aumenta el contraste entre barras poco marcadas', () => {
    const bars = image((x) => (x % 8 < 4 ? 110 : 140));
    sharpen(bars);
    const row = Array.from({ length: 24 }, (_, i) => bars.data[(48 + i) * 4]);
    expect(Math.max(...row) - Math.min(...row)).toBeGreaterThan(80);
  });
});
