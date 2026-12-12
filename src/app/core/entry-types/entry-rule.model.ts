/** Qué hace una regla con un requisito. Sin efecto, vale lo que dice el tipo de ingreso. */
export type RequirementEffect = 'required' | 'optional' | 'hidden';

/** Cambios por nombre de documento o por tipo de requisito de persona. */
export type RequirementEffects = Readonly<Record<string, RequirementEffect>>;

/** Regla de un tipo de ingreso: si coinciden el motivo y la sede, cambia lo que se pide o cómo se aprueba. */
export interface EntryRule {
  readonly id: string;
  readonly name: string;
  /** Motivos que la activan; vacío = cualquiera. */
  readonly motives: readonly string[];
  /** Sedes que la activan (`location_id`); vacío = cualquiera. */
  readonly locationIds: readonly string[];
  /** Por nombre del documento (`type_document`). */
  readonly documents: RequirementEffects;
  /** Por requisito de persona (`type_evaluation`, ej. CAMO). */
  readonly personRequirements: RequirementEffects;
  /** Al enviarla completa queda aprobada, sin pasar por los aprobadores. */
  readonly autoApprove: boolean;
}

export type EntryRuleErrorKey = 'name' | 'condition' | 'effect' | 'autoApprove';
export type EntryRuleErrors = Readonly<Partial<Record<EntryRuleErrorKey, string>>>;

export function newEntryRule(): EntryRule {
  return {
    id: crypto.randomUUID(),
    name: '',
    motives: [],
    locationIds: [],
    documents: {},
    personRequirements: {},
    autoApprove: false,
  };
}
