import { describe, expect, it } from 'vitest';
import { newMotives, toMotives } from './reason-mappers';

describe('reason-mappers', () => {
  it('lee reason_description en orden, sin vacíos ni repetidos', () => {
    const body = [
      { reason_description: 'Cotización' },
      { reason_description: '  ' },
      { description: 'Soporte técnico' },
      { reason_description: 'cotización ' },
    ];
    expect(toMotives(body)).toEqual(['Cotización', 'Soporte técnico']);
    expect(toMotives({ data: ['Otros'] })).toEqual(['Otros']);
  });

  it('solo crea los motivos que el backend no tiene (sin distinguir mayúsculas)', () => {
    expect(newMotives(['Cajero', 'Otros', 'Nuevo'], ['cajero', 'OTROS'])).toEqual(['Nuevo']);
  });
});
