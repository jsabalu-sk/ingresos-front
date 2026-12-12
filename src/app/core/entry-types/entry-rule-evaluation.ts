import {
  EntryRule,
  EntryRuleErrors,
  RequirementEffect,
  RequirementEffects,
} from './entry-rule.model';
import { EntryRequirement } from './entry-type.model';
import { motiveKey } from './reason-mappers';

/** Motivo y sede de una solicitud. */
export interface EntryRuleContext {
  readonly motive: string;
  readonly locationId: string;
}

export interface RequirementOutcome {
  readonly name: string;
  readonly effect: RequirementEffect;
}

/** Lo que se pide y cómo se aprueba una solicitud después de aplicar las reglas. */
export interface EntryRuleOutcome {
  readonly documents: readonly RequirementOutcome[];
  readonly personRequirements: readonly RequirementOutcome[];
  readonly autoApprove: boolean;
  readonly applied: readonly EntryRule[];
}

/** De menos a más exigente: si dos reglas cambian el mismo requisito, gana la menos exigente. */
const STRICTNESS: readonly RequirementEffect[] = ['hidden', 'optional', 'required'];

function matches(rule: EntryRule, { motive, locationId }: EntryRuleContext): boolean {
  const motiveOk =
    !rule.motives.length || rule.motives.some((m) => motiveKey(m) === motiveKey(motive));
  const locationOk = !rule.locationIds.length || rule.locationIds.includes(locationId);
  return motiveOk && locationOk;
}

function resolve(
  name: string,
  base: RequirementEffect,
  effects: readonly RequirementEffects[],
): RequirementOutcome {
  const changes = effects.map((e) => e[name]);
  return { name, effect: STRICTNESS.find((e) => changes.includes(e)) ?? base };
}

/** Aplica las reglas del tipo de ingreso a un motivo y una sede. */
export function evaluateEntryRules(
  rules: readonly EntryRule[],
  context: EntryRuleContext,
  documents: readonly EntryRequirement[],
  personRequirements: readonly string[],
): EntryRuleOutcome {
  const applied = rules.filter((rule) => matches(rule, context));
  const documentEffects = applied.map((r) => r.documents);
  const personEffects = applied.map((r) => r.personRequirements);
  return {
    documents: documents.map((d) =>
      resolve(d.name, d.required ? 'required' : 'optional', documentEffects),
    ),
    personRequirements: personRequirements.map((p) => resolve(p, 'required', personEffects)),
    autoApprove: applied.some((r) => r.autoApprove),
    applied,
  };
}

/** Qué le falta a una regla para poder guardarse (vacío = válida). */
export function entryRuleErrors(rule: EntryRule): EntryRuleErrors {
  const hasCondition = rule.motives.length > 0 || rule.locationIds.length > 0;
  const hasEffect =
    rule.autoApprove ||
    Object.keys(rule.documents).length > 0 ||
    Object.keys(rule.personRequirements).length > 0;
  return {
    ...(!rule.name.trim() && { name: 'Escribe un nombre para la regla.' }),
    ...(!hasCondition && { condition: 'Elige al menos un motivo o una sede.' }),
    ...(!hasEffect && {
      effect: 'Cambia al menos un requisito o activa la aprobación automática.',
    }),
    // Sin sede aprobaría en toda la empresa.
    ...(rule.autoApprove &&
      !rule.locationIds.length && {
        autoApprove: 'Para aprobar automáticamente debes elegir al menos una sede.',
      }),
  };
}
