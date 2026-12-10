import { describe, expect, it } from 'vitest';
import { homeIndicators } from './home-summary';

describe('homeIndicators', () => {
  it('arma los indicadores con los conteos del backend', () => {
    const counts = homeIndicators({
      total: 9,
      pending: 4,
      inReview: 2,
      approved: 1,
      observed: 2,
    }).map((i) => `${i.label}:${i.count}`);
    expect(counts).toEqual(['Por completar:4', 'En revisión:2', 'Aprobadas:1', 'Observadas:2']);
  });
});
