import { describe, expect, it } from 'vitest';
import { entryRuleErrors, evaluateEntryRules } from './entry-rule-evaluation';
import { EntryRule } from './entry-rule.model';
import { EntryRequirement } from './entry-type.model';

const rule = (changes: Partial<EntryRule>): EntryRule => ({
  id: 'r',
  name: 'Regla',
  motives: [],
  locationIds: [],
  documents: {},
  personRequirements: {},
  autoApprove: false,
  ...changes,
});
const documents: readonly EntryRequirement[] = [
  { name: 'SCTR Salud', category: 'GESTOR', required: true },
  { name: 'Plan', category: 'SMA', required: false },
];
const evaluate = (rules: readonly EntryRule[], motive = 'Cajero', locationId = 's1') =>
  evaluateEntryRules(rules, { motive, locationId }, documents, ['CAMO']);

describe('evaluateEntryRules', () => {
  it('sin reglas vale lo que dice el tipo', () => {
    const outcome = evaluate([]);
    expect(outcome.documents.map((d) => d.effect)).toEqual(['required', 'optional']);
    expect(outcome.personRequirements).toEqual([{ name: 'CAMO', effect: 'required' }]);
    expect(outcome.autoApprove).toBe(false);
  });

  it('por motivo: en Cajero no pide el documento, en otros motivos sí', () => {
    const rules = [rule({ motives: ['cajero'], documents: { 'SCTR Salud': 'hidden' } })];
    expect(evaluate(rules).documents[0].effect).toBe('hidden');
    expect(evaluate(rules, 'Cotización').documents[0].effect).toBe('required');
  });

  it('por sede: no se carga el CAMO ni pasa por aprobadores', () => {
    const rules = [
      rule({ locationIds: ['s1'], personRequirements: { CAMO: 'hidden' }, autoApprove: true }),
    ];
    expect(evaluate(rules).personRequirements[0].effect).toBe('hidden');
    expect(evaluate(rules).autoApprove).toBe(true);
    expect(evaluate(rules, 'Cajero', 's2').applied).toEqual([]);
  });

  it('con motivo y sede exige que coincidan los dos', () => {
    const rules = [rule({ motives: ['Cajero'], locationIds: ['s1'], autoApprove: true })];
    expect(evaluate(rules).autoApprove).toBe(true);
    expect(evaluate(rules, 'Cotización').autoApprove).toBe(false);
    expect(evaluate(rules, 'Cajero', 's2').autoApprove).toBe(false);
  });

  it('si dos reglas cambian el mismo documento gana la menos exigente', () => {
    const rules = [
      rule({ motives: ['Cajero'], documents: { Plan: 'required' } }),
      rule({ locationIds: ['s1'], documents: { Plan: 'hidden' } }),
    ];
    expect(evaluate(rules).documents[1].effect).toBe('hidden');
    expect(evaluate(rules.slice(0, 1)).documents[1].effect).toBe('required');
  });
});

describe('entryRuleErrors', () => {
  it('pide nombre, condición y efecto', () => {
    expect(Object.keys(entryRuleErrors(rule({ name: ' ' })))).toEqual([
      'name',
      'condition',
      'effect',
    ]);
  });

  it('la aprobación automática exige una sede', () => {
    expect(
      entryRuleErrors(rule({ motives: ['Cajero'], autoApprove: true })).autoApprove,
    ).toBeTruthy();
    expect(entryRuleErrors(rule({ locationIds: ['s1'], autoApprove: true }))).toEqual({});
  });
});
