import { describe, expect, it } from 'vitest';
import { personRequirementInCycle } from './entry-request.model';

describe('personRequirementInCycle', () => {
  it('quita el CAMO si el ciclo no tiene Salud Ocupacional (Visita Técnica, SOL-0015)', () => {
    const stages = ['Gestor Ingresos'];
    expect(personRequirementInCycle('CAMO', stages)).toBe(false);
    expect(personRequirementInCycle('SEGURO', stages)).toBe(true);
  });

  it('pide el CAMO si el ciclo tiene Salud Ocupacional (Contratista)', () => {
    expect(personRequirementInCycle('CAMO', ['SMA', 'Salud Ocupacional', 'Gestor Ingresos'])).toBe(
      true,
    );
  });

  it('sin etapas (cargando o error) muestra todos', () => {
    expect(personRequirementInCycle('CAMO', undefined)).toBe(true);
    expect(personRequirementInCycle('CAMO', [])).toBe(true);
  });
});
