import { EntryRule, RequirementEffect, personRequirementLabel } from '@core/entry-types';
import { BadgeColor, SelectOption } from '@shared/ui';

/** Valor del select cuando la regla no cambia el requisito. */
export const NO_CHANGE = 'default';

export const DOCUMENT_EFFECTS: readonly SelectOption[] = [
  { value: NO_CHANGE, label: 'Sin cambio' },
  { value: 'hidden', label: 'No se pide' },
  { value: 'optional', label: 'Opcional' },
  { value: 'required', label: 'Obligatorio' },
];
export const PERSON_EFFECTS: readonly SelectOption[] = [
  { value: NO_CHANGE, label: 'Sin cambio' },
  { value: 'hidden', label: 'No se pide' },
];

export const EFFECT_VIEW: Readonly<
  Record<RequirementEffect, { label: string; color: BadgeColor }>
> = {
  required: { label: 'Obligatorio', color: 'primary' },
  optional: { label: 'Opcional', color: 'gray' },
  hidden: { label: 'No se pide', color: 'warning' },
};

/** Resumen de una regla para la lista: cuándo se aplica y qué cambia. */
export interface EntryRuleSummary {
  readonly motives: string;
  readonly locations: string;
  readonly changes: readonly string[];
}

export function entryRuleSummary(
  rule: EntryRule,
  locationName: (id: string) => string,
): EntryRuleSummary {
  const change = (name: string, effect: RequirementEffect) =>
    `${name}: ${EFFECT_VIEW[effect].label.toLowerCase()}`;
  return {
    motives: rule.motives.join(', ') || 'Cualquiera',
    locations: rule.locationIds.map(locationName).join(', ') || 'Cualquiera',
    changes: [
      ...Object.entries(rule.documents).map(([name, effect]) => change(name, effect)),
      ...Object.entries(rule.personRequirements).map(([tipo, effect]) =>
        change(personRequirementLabel(tipo), effect),
      ),
      ...(rule.autoApprove ? ['Se aprueba automáticamente'] : []),
    ],
  };
}
